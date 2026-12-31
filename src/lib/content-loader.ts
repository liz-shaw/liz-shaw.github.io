import { lstat, stat } from 'node:fs/promises';
import { join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader, LoaderContext } from 'astro/loaders';
import type { AuthorMetadata, ContentData } from '../content.config';
import {
  attachmentOwner, bookDirectory, bookType, contentRoot, identify, readSource, stem, walkContent,
} from './content-files';
import { contentFormat } from './content-formats';
import { indexText } from './index-text';

type File = { data: ContentData; body?: string; synthetic?: boolean };

export function contentFiles(schema: { parse: (data: unknown) => AuthorMetadata }): Loader {
  async function discover(root: string) {
    const paths = await walkContent(root);
    const files = new Set(paths);
    const source = new Map<string, { metadata: AuthorMetadata; format: ContentData['format']; body?: string }>();
    const bookFiles = new Map<string, string>();
    const draftGroups = new Set<string>();
    for (const file of paths) {
      const format = contentFormat(file);
      if (!format) continue;
      try {
        const { raw, body } = await readSource(root, file, files);
        const metadata = schema.parse(raw);
        source.set(file, { metadata, format, body });
        const directory = bookDirectory(file);
        if (directory && metadata.draft && !attachmentOwner(file) && stem(file) === 'index'
            && (format === 'markdown' || format === 'mdx')) {
          draftGroups.add(posix.dirname(file));
        }
        const expected = directory && file.slice(directory.length + 1);
        if (directory && !attachmentOwner(file) && expected && !expected.includes('/') && stem(file) === 'index'
            && (format === 'markdown' || format === 'mdx')) {
          if (bookFiles.has(directory)) throw new Error('A book can only have one index.md or index.mdx');
          bookFiles.set(directory, file);
        }
      } catch (error) {
        throw new Error(`${file}: ${String(error)}`);
      }
    }

    function insideDraftGroup(file: string) {
      for (let parent = posix.dirname(file); parent !== '.'; parent = posix.dirname(parent)) {
        if (draftGroups.has(parent)) return true;
      }
      return false;
    }
    for (const [file, item] of source) {
      const directory = bookDirectory(file);
      if (!directory || attachmentOwner(file) || bookFiles.has(directory) || item.metadata.draft || insideDraftGroup(file)) continue;
      if (item.format === 'markdown' || item.format === 'mdx' || item.format === 'pdf') {
        bookFiles.set(directory, `${directory}/index.md`);
      }
    }

    const records = new Map<string, File>();
    for (const file of bookFiles.values()) {
      const index = source.get(file);
      if (index?.metadata.draft) continue;
      const metadata = index?.metadata ?? schema.parse({});
      const type = metadata.type ?? 'book';
      if (!bookType(type)) throw new Error(`${file}: Book index type must be book, course-notes or study-guide`);
      const data = identify(file, { ...metadata, type }, index?.format ?? 'markdown');
      records.set(file, { data, body: index?.body, synthetic: !index });
    }

    for (const [file, { metadata, format, body }] of source) {
      if (records.has(file) || metadata.draft || attachmentOwner(file) || insideDraftGroup(file)) continue;
      const directory = bookDirectory(file);
      const book = directory ? bookFiles.get(directory) : undefined;
      if (book && !records.has(book)) continue;
      const isChapter = !!book && ['markdown', 'mdx', 'pdf'].includes(format);
      if (metadata.type === 'chapter' && !isChapter) throw new Error(`${file}: Chapter must be inside a Library book directory`);
      if (metadata.type && bookType(metadata.type)) throw new Error(`${file}: Put book metadata in the book index file`);
      const parent = isChapter ? records.get(book!)?.data : undefined;
      const data = identify(file, parent ? {
        ...metadata, subject: parent.subject, topic: parent.topic, type: 'chapter',
      } : metadata, format, isChapter ? book : undefined);
      records.set(file, { data, body });
    }

    const owners = new Map<string, string | undefined>();
    for (const file of new Set([...source.keys(), ...records.keys()])) {
      if (attachmentOwner(file)) continue;
      const key = file.slice(0, file.lastIndexOf('.'));
      owners.set(key, owners.has(key) || !records.has(file) ? undefined : file);
    }
    for (const [file, { metadata, format }] of source) {
      const key = attachmentOwner(file);
      const owner = key && owners.get(key);
      if (!owner || metadata.draft || format === 'markdown' || format === 'mdx') continue;
      records.set(file, { data: { ...identify(file, metadata, format), attachmentOf: owner } });
    }
    return records;
  }

  async function sync(context: LoaderContext, root: string) {
    const records = await discover(root);
    const next = [];
    for (const [id, { data, body, synthetic }] of records) {
      const filePath = join(root, id);
      const resolvedPath = relative(fileURLToPath(context.config.root), filePath).split(sep).join('/');
      const info = synthetic ? undefined : await stat(filePath);
      const digest = context.generateDigest({ data, body, formatVersion: 3, size: info?.size, modified: info?.mtimeMs });
      const old = context.store.get(id);
      if (old?.digest === digest) {
        if (old.deferredRender) context.store.addModuleImport(resolvedPath);
        next.push(old);
        continue;
      }

      let indexedBody = body === undefined ? undefined : indexText(body, data.format === 'mdx');
      if (data.format === 'pdf') {
        try {
          const { extractPdf } = await import('./pdf-text');
          indexedBody = await extractPdf(filePath);
          data.pdfStatus = indexedBody ? 'text' : 'no-text';
        } catch (error) {
          context.logger.warn(`${id}: PDF text extraction unavailable (${String(error)})`);
          data.pdfStatus = 'unavailable';
        }
      }
      const validated = await context.parseData({ id, data, filePath });
      const deferredRender = data.format === 'mdx';
      const rendered = data.format === 'markdown' && !synthetic
        ? await context.renderMarkdown(body ?? '')
        : undefined;
      next.push({ id, data: validated, body: indexedBody, filePath: resolvedPath, digest, deferredRender, rendered });
    }
    for (const record of next) context.store.set(record);
    for (const id of context.store.keys()) if (!records.has(id)) context.store.delete(id);
  }

  return {
    name: 'letzi-files',
    async load(context) {
      let root = fileURLToPath(context.config.root);
      for (const directory of contentRoot.split('/')) {
        root = join(root, directory);
        if (!(await lstat(root)).isDirectory()) {
          throw new Error(`Content root must be a local directory without symbolic links: ${root}`);
        }
      }
      await sync(context, root);
      if (!context.watcher) return;

      let timer: ReturnType<typeof setTimeout> | undefined;
      let pending = Promise.resolve();
      function onChange(event: string, path: string) {
        if (!['add', 'change', 'unlink', 'addDir', 'unlinkDir'].includes(event)) return;
        const subpath = relative(root, resolve(path));
        if (!subpath || subpath === '..' || subpath.startsWith('..' + sep) || resolve(root, subpath) !== resolve(path)) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          pending = pending.then(() => sync(context, root)).catch((error) => context.logger.error(String(error)));
        }, 80);
      }
      context.watcher.add(root);
      context.watcher.on('all', onChange);
    },
  };
}
