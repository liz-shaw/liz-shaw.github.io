import { readdir, readFile } from 'node:fs/promises';
import { extname, join, posix } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { AuthorMetadata, ContentData } from '../content.config';
import { contentSections, type ContentSection } from '../config/site';
import { libraryKinds, personalCategories, taxonomy, type Subject } from '../config/taxonomy';
import { contentFormat } from './content-formats';
import { ignoredName, publicFile } from './public-path';

export { contentRoot } from './public-path';
const numbered = /^\s*\d+(?:[._-]\d+)*(?:[._ -]+)(?=\S)/u;
const encoder = (segment: string) => encodeURIComponent(segment);
export const encodePath = (path: string) => path.split('/').map(encoder).join('/');
export const stem = (file: string) => posix.basename(file, extname(file));
export const titleFrom = (label: string) => label.replace(numbered, '').replace(/[_-]+/g, ' ').trim()
  .replace(/^[a-z]/u, (letter) => letter.toUpperCase());
export const slugFrom = (text: string) => text.normalize('NFC').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
export const bookType = (type: string): type is keyof typeof libraryKinds => Object.hasOwn(libraryKinds, type);

export async function walkContent(root: string, directory = '', blocked?: (file: string) => void): Promise<string[]> {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const paths: string[] = [];
  for (const entry of entries) {
    const name = entry.name;
    if (ignoredName(name)) continue;
    if (!directory && !contentSections.includes(name as ContentSection)) {
      if (entry.isDirectory() || contentFormat(name)) blocked?.(name);
      continue;
    }
    const path = directory ? `${directory}/${name}` : name;
    if (entry.isDirectory()) paths.push(...await walkContent(root, path, blocked));
    else if (entry.isFile()) paths.push(path);
    else blocked?.(path);
  }
  return paths.sort();
}

export class InvalidFrontmatter extends Error {}

export function readFrontmatter(source: string) {
  const normalized = source.replace(/^\uFEFF/, '');
  if (!/^---[ \t]*\r?\n/u.test(normalized)) return { raw: {}, body: normalized };
  const match = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/mu.exec(normalized);
  if (!match || match.index !== 0) throw new InvalidFrontmatter('Unclosed YAML front matter.');
  try {
    const raw = readMetadata(match[1]);
    if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Expected a YAML mapping');
    return { raw, body: normalized.slice(match[0].length) };
  } catch {
    throw new InvalidFrontmatter('Invalid YAML front matter.');
  }
}

export function readMetadata(source: string) {
  const data: unknown = parseYaml(source, { maxAliasCount: 0 });
  return data ?? {};
}

export async function readSource(root: string, file: string, files: Set<string>) {
  const format = contentFormat(file);
  if (format === 'markdown' || format === 'mdx') {
    return readFrontmatter(await readFile(await publicFile(root, file), 'utf8'));
  }
  const sidecar = [`${file}.meta.yaml`, `${file.slice(0, -extname(file).length)}.meta.yaml`]
    .find((candidate) => files.has(candidate));
  if (!sidecar) return { raw: {}, body: undefined };
  return { raw: readMetadata(await readFile(await publicFile(root, sidecar), 'utf8')), body: undefined };
}

const sharedFolders = new Set(['pic', 'pics', 'image', 'images', 'asset', 'assets', 'attachment', 'attachments', '99-assets']);
export const isSharedAttachmentFolder = (name: string) => sharedFolders.has(name.toLowerCase());
export function isSharedAttachment(file: string) {
  return file.split('/').slice(1, -1).some(isSharedAttachmentFolder);
}

export function attachmentOwner(file: string) {
  const parts = file.split('/');
  const index = parts.findIndex((part) => part === '_assets' || part.endsWith('.assets'));
  if (index === -1) return;
  const dir = parts.slice(0, index);
  const name = parts[index] === '_assets' ? 'index' : parts[index].slice(0, -'.assets'.length);
  return [...dir, name].join('/');
}

function subjectFromDirectory(directory: string): Subject | undefined {
  const subject = slugFrom(directory);
  return Object.hasOwn(taxonomy, subject) ? subject as Subject : undefined;
}

export function bookDirectory(file: string) {
  const parts = file.split('/');
  return !isSharedAttachment(file) && parts[0] === 'library' && parts.length >= 5 && subjectFromDirectory(parts[1])
    ? parts.slice(0, 4).join('/')
    : undefined;
}

export function identify(file: string, metadata: AuthorMetadata, format: ContentData['format'], book?: string): ContentData {
  const [sectionName, first, second] = file.split('/');
  const section = sectionName as ContentSection;
  const name = stem(file);
  const directory = posix.dirname(file);
  const indexed = name === 'index';
  const basename = indexed ? posix.basename(directory) : name;
  const subject = metadata.subject ?? (file.split('/').length >= 3 ? subjectFromDirectory(first) : undefined);
  const topic = subject ? metadata.topic ?? (file.split('/').length >= 4 ? second : 'general') : undefined;
  const topicId = topic ? slugFrom(topic) : undefined;
  if (topic && !topicId) throw new Error('Topic must contain letters or numbers');
  if (metadata.topic && !subject) throw new Error('Topic requires a subject in metadata or the directory path');
  const topicLabel = topicId && subject
    ? (taxonomy[subject].topics as Record<string, string>)[topicId] ?? titleFrom(topic!)
    : undefined;
  const type = metadata.type ?? (book ? 'chapter' : 'article');
  const slug = metadata.slug ?? slugFrom(basename.replace(numbered, ''));
  if (!slug) throw new Error('File name needs letters or numbers, or an explicit slug');
  const title = metadata.title ?? titleFrom(basename);
  const language = metadata.language ?? (/\p{Script=Han}/u.test(title) ? 'zh' : 'en');
  const category = section === 'personal'
    ? metadata.category ?? (Object.hasOwn(personalCategories, first) ? first as ContentData['category'] : 'thoughts')
    : undefined;
  const relative = book ? file.slice(posix.dirname(book).length + 1).split('/') : [];
  const chapterKey = relative.length ? [...relative.slice(0, -1), name] : [];
  const groups = chapterKey.slice(0, -1);
  return {
    ...metadata, file, format, section, title, slug, language, category, topic, topicId, topicLabel, subject,
    type, book, groups, chapterKey, tags: [...new Set(metadata.tags)],
  };
}
