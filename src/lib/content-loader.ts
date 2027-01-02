import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader, LoaderContext } from 'astro/loaders';
import type { AuthorMetadata, ContentData } from '../content.config';
import {
  attachmentOwner, bookDirectory, bookType, identify, InvalidFrontmatter, isSharedAttachment, readSource, stem, walkContent,
} from './content-files';
import { contentFormat } from './content-formats';
import { indexText, normalizeImportedMarkdown } from './index-text';
import { publicFile, publicRoot } from './public-path';

type File = { data: ContentData; body?: string; synthetic?: boolean };
const chapterFormats = new Set<ContentData['format']>(['markdown', 'mdx', 'pdf', 'xmind']);
type Issue = { kind: string; file: string; detail: string; line?: number };
type Schema = {
  parse: (data: unknown) => AuthorMetadata;
  safeParse: (data: unknown) => { success: true; data: AuthorMetadata }
    | { success: false; error: { issues: { path: PropertyKey[] }[] } };
};

export function contentFiles(schema: Schema, metadataKeys: Set<string>): Loader {
  async function discover(root: string, issues: Issue[]) {
    const paths = await walkContent(root, '', (file) => issues.push({
      kind: 'classification', file, detail: file.includes('/') ? 'Symbolic link or special file ignored.'
        : 'Path outside a site section or non-regular path ignored.',
    }));
    const files = new Set(paths);
    const source = new Map<string, { metadata: AuthorMetadata; format: ContentData['format']; body?: string; aliases?: string[] }>();
    const bookFiles = new Map<string, string>();
    const topicCourses = new Set<string>();
    const draftGroups = new Set<string>();
    const isLibraryIndex = (file: string) => file.startsWith('library/') && !attachmentOwner(file) &&
      !isSharedAttachment(file) && stem(file) === 'index';
    function directoryFor(file: string) {
      const topic = file.split('/').slice(0, 3).join('/');
      return topicCourses.has(topic) && !isSharedAttachment(file) ? topic : bookDirectory(file);
    }
    for (const file of paths) {
      const format = contentFormat(file);
      if (!format) {
        if (isSharedAttachment(file) && !file.endsWith('.meta.yaml')) issues.push({
          kind: 'classification', file, detail: 'Unsupported attachment type.',
        });
        continue;
      }
      try {
        const { raw, body } = await readSource(root, file, files);
        let aliases: string[] | undefined;
        let metadata;
        if (format === 'markdown' && raw && typeof raw === 'object' && !Array.isArray(raw)) {
          const fields = raw as Record<string, unknown>;
          const compatible = Object.fromEntries(Object.entries(fields).filter(([key]) => metadataKeys.has(key)));
          if (fields.publish === false || ('draft' in fields && typeof fields.draft !== 'boolean')) {
            compatible.draft = true;
            if (fields.publish !== false) issues.push({ kind: 'classification', file, detail: 'Invalid draft flag; treated as a draft.' });
          }
          const alias = fields.aliases ?? fields.alias;
          aliases = (Array.isArray(alias) ? alias : [alias])
            .filter((value): value is string => typeof value === 'string' && !!value.trim()).map((value) => value.trim());
          let result = schema.safeParse(compatible);
          if (!result.success) {
            const invalid = [...new Set(result.error.issues.map((issue) => String(issue.path[0] ?? '')))];
            for (const key of invalid) delete compatible[key];
            issues.push({ kind: 'classification', file, detail: 'Incompatible metadata omitted: ' + invalid.join(', ') });
            result = schema.safeParse(compatible);
          }
          metadata = result.success ? result.data : schema.parse({ draft: true });
        } else {
          metadata = schema.parse(raw);
        }
        source.set(file, { metadata, format, body, aliases });
        if (isLibraryIndex(file) && (format === 'markdown' || format === 'mdx') && metadata.draft) {
          draftGroups.add(posix.dirname(file));
        }
      } catch (error) {
        if (format === 'markdown' && error instanceof InvalidFrontmatter) {
          issues.push({ kind: 'classification', file, detail: error.message + ' Note omitted.' });
          if (isLibraryIndex(file)) draftGroups.add(posix.dirname(file));
          continue;
        }
        throw new Error(`${file}: ${String(error)}`);
      }
    }

    function insideDraftGroup(file: string) {
      for (let parent = posix.dirname(file); parent !== '.'; parent = posix.dirname(parent)) {
        if (draftGroups.has(parent)) return true;
      }
      return false;
    }
    for (const [file, { metadata, format }] of source) {
      if (!isLibraryIndex(file) || !['markdown', 'mdx'].includes(format) || insideDraftGroup(file)) continue;
      const parts = file.split('/');
      if (parts.length === 4 && metadata.type && bookType(metadata.type)) topicCourses.add(posix.dirname(file));
    }
    for (const [file, { format }] of source) {
      if (!isLibraryIndex(file) || !['markdown', 'mdx'].includes(format) || insideDraftGroup(file)) continue;
      const directory = directoryFor(file);
      if (!directory || posix.dirname(file) !== directory) continue;
      if (bookFiles.has(directory)) throw new Error('A book can only have one Markdown or MDX index');
      bookFiles.set(directory, file);
    }
    for (const [file, item] of source) {
      const directory = directoryFor(file);
      if (!directory || attachmentOwner(file) || bookFiles.has(directory) || item.metadata.draft || insideDraftGroup(file)) continue;
      if (chapterFormats.has(item.format)) {
        bookFiles.set(directory, `${directory}/index.md`);
      }
    }

    const records = new Map<string, File>();
    function identifyDocument(file: string, metadata: AuthorMetadata, format: ContentData['format'], book?: string) {
      try {
        return identify(file, metadata, format, book);
      } catch (error) {
        if (format !== 'markdown' || !(error instanceof Error)) throw error;
        issues.push({ kind: 'classification', file, detail: error.message + ' Note omitted.' });
      }
    }
    for (const file of bookFiles.values()) {
      const index = source.get(file);
      if (index?.metadata.draft) continue;
      const metadata = index?.metadata ?? schema.parse({});
      let type = metadata.type ?? 'book';
      if (!bookType(type)) {
        if (index?.format !== 'markdown') throw new Error(`${file}: Book index type must be book, course-notes or study-guide`);
        issues.push({ kind: 'classification', file, detail: 'Book index has a non-book type; using book.' });
        type = 'book';
      }
      const data = identifyDocument(file, { ...metadata, type }, index?.format ?? 'markdown');
      if (!data) continue;
      records.set(file, { data: { ...data, aliases: index?.aliases }, body: index?.body, synthetic: !index });
    }

    for (const [file, { metadata, format, body, aliases }] of source) {
      if (records.has(file) || metadata.draft || attachmentOwner(file) || insideDraftGroup(file)) continue;
      if (isSharedAttachment(file)) {
        if (format === 'markdown' || format === 'mdx') {
          issues.push({ kind: 'classification', file, detail: 'Note in a shared attachment folder was excluded from the catalog.' });
        } else {
          records.set(file, { data: { ...identify(file, { ...metadata, slug: 'attachment' }, format), sharedAttachment: true } });
        }
        continue;
      }
      const directory = directoryFor(file);
      const book = directory ? bookFiles.get(directory) : undefined;
      if (book && !records.has(book)) continue;
      const isChapter = !!book && chapterFormats.has(format);
      const invalidType = metadata.type === 'chapter' && !isChapter || metadata.type && bookType(metadata.type);
      if (invalidType && format !== 'markdown') throw new Error(`${file}: Metadata type does not match the file location`);
      if (invalidType) issues.push({ kind: 'classification', file, detail: 'Incompatible type omitted; classified by directory.' });
      const parent = isChapter ? records.get(book!)?.data : undefined;
      const data = identifyDocument(file, parent ? {
        ...metadata, subject: parent.subject, topic: parent.topic, type: 'chapter',
      } : { ...metadata, type: invalidType ? undefined : metadata.type }, format, isChapter ? book : undefined);
      if (data) records.set(file, { data: { ...data, aliases }, body });
    }

    const owners = new Map<string, string | undefined>();
    for (const file of new Set([...source.keys(), ...records.keys()])) {
      if (attachmentOwner(file) || isSharedAttachment(file)) continue;
      const key = file.slice(0, file.lastIndexOf('.'));
      owners.set(key, owners.has(key) || !records.has(file) ? undefined : file);
    }
    for (const [file, { metadata, format }] of source) {
      const key = attachmentOwner(file);
      const owner = key && owners.get(key);
      if (!owner || metadata.draft || insideDraftGroup(file) || format === 'markdown' || format === 'mdx') continue;
      records.set(file, { data: { ...identify(file, metadata, format), attachmentOf: owner } });
    }
    return records;
  }

  async function sync(context: LoaderContext, root: string) {
    const issues: Issue[] = [];
    const records = await discover(root, issues);
    const names = new Map<string, string[]>();
    for (const file of records.keys()) {
      if (stem(file) === 'index') continue;
      const key = posix.basename(file).normalize('NFC').toLowerCase();
      names.set(key, [...(names.get(key) ?? []), file]);
    }
    for (const files of names.values()) if (files.length > 1) {
      for (const file of files) issues.push({ kind: 'duplicate-filename', file, detail: files.filter((name) => name !== file).join(', ') });
    }
    const next = [];
    for (const [id, { data, body, synthetic }] of records) {
      const filePath = synthetic ? join(root, id) : await publicFile(root, id);
      const resolvedPath = relative(fileURLToPath(context.config.root), filePath).split(sep).join('/');
      const info = synthetic ? undefined : await stat(filePath);
      const digest = context.generateDigest({
        data, body, formatVersion: data.format === 'xmind' ? 9 : 7, size: info?.size, modified: info?.mtimeMs,
      });
      const old = context.store.get(id);
      if (old?.digest === digest) {
        if (old.deferredRender) context.store.addModuleImport(resolvedPath);
        next.push(old);
        continue;
      }

      const compatibleBody = body === undefined || data.format !== 'markdown' ? body : normalizeImportedMarkdown(body);
      let indexedBody = compatibleBody === undefined ? undefined : indexText(compatibleBody, data.format === 'mdx');
      if (data.format === 'pdf' && !data.sharedAttachment) {
        try {
          const { extractPdf } = await import('./pdf-text');
          indexedBody = await extractPdf(filePath);
          data.pdfStatus = indexedBody ? 'text' : 'no-text';
        } catch (error) {
          context.logger.warn(`${id}: PDF text extraction unavailable (${String(error)})`);
          data.pdfStatus = 'unavailable';
        }
      }
      if (data.format === 'xmind' && !data.sharedAttachment) {
        try {
          const { xmindIndexText } = await import('./xmind-preview');
          indexedBody = await xmindIndexText(filePath);
        } catch {
          context.logger.warn(id + ': XMind content could not be indexed. The original remains downloadable.');
        }
      }
      const validated = await context.parseData({ id, data, filePath });
      const deferredRender = data.format === 'mdx';
      const rendered = data.format === 'markdown' && !synthetic
        ? await context.renderMarkdown(compatibleBody ?? '')
        : undefined;
      next.push({ id, data: validated, body: indexedBody, filePath: resolvedPath, digest, deferredRender, rendered });
    }
    for (const record of next) context.store.set(record);
    for (const id of context.store.keys()) if (!records.has(id)) context.store.delete(id);
    for (const record of next) {
      const metadata = record.rendered?.metadata as { frontmatter?: { letziSyntaxIssues?: { detail: string; line?: number }[] } } | undefined;
      for (const issue of metadata?.frontmatter?.letziSyntaxIssues ?? []) issues.push({ kind: 'unsupported-syntax', file: record.id, ...issue });
    }
    const directory = join(fileURLToPath(context.config.root), '.astro');
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'markdown-loader-diagnostics.json'), JSON.stringify(issues, null, 2) + '\n');
  }

  return {
    name: 'letzi-files',
    async load(context) {
      const root = await publicRoot(fileURLToPath(context.config.root));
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
