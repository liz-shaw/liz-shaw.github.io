import { getCollection, type CollectionEntry } from 'astro:content';
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { slug as headingSlug } from 'github-slugger';
import { catalogs, navigation, sectionHref, type ContentSection } from '../config/site';
import { personalCategories, tags, taxonomy, type PersonalCategory, type Subject } from '../config/taxonomy';
import { bookType, encodePath, isSharedAttachmentFolder, slugFrom, stem, titleFrom } from './content-files';
import { fragmentIds, type LinkIssue, type XmindEmbed } from './markdown-links';

export type CatalogEntry = CollectionEntry<'knowledge'>;
export type Scope = { subject?: Subject; topic?: string; category?: PersonalCategory };
export type Crumb = { label: string; href?: string };
export type ChapterLink = { label: string; href?: string; language?: string; current?: boolean; children?: ChapterLink[] };

const collator = new Intl.Collator('en', { numeric: true });
const chapterNumber = (part: string) => {
  if (part === 'index') return -1;
  return /^\d+/u.test(part) ? Number.parseInt(part, 10) : Infinity;
};
const sectionDate = (entry: CatalogEntry) => entry.data.updated ?? entry.data.created;
export const byRecent = (a: CatalogEntry, b: CatalogEntry) =>
  (sectionDate(b) ?? '').localeCompare(sectionDate(a) ?? '') || collator.compare(a.data.title, b.data.title);
export const byCreated = (a: CatalogEntry, b: CatalogEntry) =>
  (b.data.created ?? '').localeCompare(a.data.created ?? '') || collator.compare(a.data.title, b.data.title);
export const tagId = (tag: string) => tag.normalize('NFC').toLowerCase().replace(/\s+/gu, '-');
export const tagLabel = (tag: string) => (tags as Record<string, string>)[tagId(tag)] ?? tag;
export const groupSlug = (label: string) => slugFrom(titleFrom(label)) || slugFrom(label);
export const isDocument = ({ data }: CatalogEntry) => data.format === 'markdown' || data.format === 'mdx';
// Astro's dev router preserves URI-reserved characters such as "+" when decoding a path.
const publicFilePath = (file: string) => encodeURI(file).replace(/[#?]/g, (value) => encodeURIComponent(value));
export const fileHref = ({ data }: CatalogEntry) => '/content-files/' + publicFilePath(data.file);
export const xmindDataHref = ({ data }: CatalogEntry) => '/xmind-data/' + publicFilePath(data.file) + '.json';

function compareChapters(a: CatalogEntry, b: CatalogEntry, rank: Map<string, number>) {
  const left = a.data.chapterKey;
  const right = b.data.chapterKey;
  const path = ({ data }: CatalogEntry, depth: number) => [...data.groups.slice(0, depth),
    data.groups[depth] ?? posix.basename(data.file),
  ].join('/');
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
    if (rank.size) {
      if (left[index] === 'index' && index === left.length - 1 && right[index] !== 'index') return -1;
      if (right[index] === 'index' && index === right.length - 1 && left[index] !== 'index') return 1;
      const rankDifference = (rank.get(path(a, index)) ?? rank.size) - (rank.get(path(b, index)) ?? rank.size);
      if (rankDifference) return rankDifference;
    }
    const aOrder = index === left.length - 1 ? a.data.order ?? chapterNumber(left[index]) : chapterNumber(left[index]);
    const bOrder = index === right.length - 1 ? b.data.order ?? chapterNumber(right[index]) : chapterNumber(right[index]);
    if (aOrder !== bOrder) return aOrder < bOrder ? -1 : 1;
    const byName = collator.compare(left[index], right[index]);
    if (byName) return byName;
  }
  return left.length - right.length || collator.compare(a.id, b.id);
}

export function categoryHref(section: ContentSection, scope: Scope = {}) {
  const path = [scope.subject, scope.topic, scope.category].filter(Boolean).join('/');
  return sectionHref(section) + (path ? `${encodePath(path)}/` : '');
}

export function scopeOf({ data }: CatalogEntry): Scope {
  if (data.section === 'personal') return data.category ? { category: data.category } : {};
  return { ...(data.subject && { subject: data.subject }), ...(data.topicId && { topic: data.topicId }) };
}

export function catalogGroupId(subject: Subject, topic?: string) {
  return topic ? `topic-${subject}--${topic}` : `subject-${subject}`;
}

export function catalogTopics(entries: CatalogEntry[], subject: Subject) {
  const groups = new Map<string, { id: string; label: string; items: CatalogEntry[] }>();
  for (const entry of entries) {
    const { topicId: id, topicLabel: label } = entry.data;
    if (entry.data.subject !== subject || !id || !label) continue;
    const group = groups.get(id) ?? { id, label, items: [] };
    group.items.push(entry);
    groups.set(id, group);
  }
  const preferred = Object.keys(taxonomy[subject].topics);
  return [...groups.values()].sort((a, b) => {
    const rank = (id: string) => preferred.includes(id) ? preferred.indexOf(id) : preferred.length;
    return rank(a.id) - rank(b.id) || collator.compare(a.label, b.label);
  });
}

let buildContent: ReturnType<typeof readContent> | undefined;
export function loadContent() {
  return import.meta.env.PROD ? (buildContent ??= readContent()) : readContent();
}

async function readContent() {
  const files = await getCollection('knowledge');
  const published = files.filter(({ data }) => !data.attachmentOf && !data.sharedAttachment);
  const byFile = new Map(files.map((entry) => [entry.data.file, entry]));
  const lookupKey = (value: string) => value.normalize('NFC').toLowerCase();
  const byLooseFile = new Map<string, CatalogEntry[]>();
  const byName = new Map<string, CatalogEntry[]>();
  function addLookup(map: Map<string, CatalogEntry[]>, key: string, entry: CatalogEntry) {
    const normalized = lookupKey(key);
    const matches = map.get(normalized) ?? [];
    if (!matches.includes(entry)) matches.push(entry);
    map.set(normalized, matches);
  }
  for (const entry of files) {
    const file = entry.data.file;
    addLookup(byLooseFile, file, entry);
    for (const name of [posix.basename(file), stem(file), ...(entry.data.aliases ?? [])]) addLookup(byName, name, entry);
  }
  const publicCatalog = published.filter(({ data }) => !data.book).sort(byRecent);
  const semantic = new Map<string, CatalogEntry[]>();
  const chapters = new Map<string, CatalogEntry[]>();
  const attachmentLists = new Map<string, CatalogEntry[]>();
  const topics = new Map<string, string>();

  for (const entry of files) {
    const { data } = entry;
    if (data.sharedAttachment) continue;
    const key = `${data.book ? 'chapters' : data.section}:${data.slug}`;
    const matches = semantic.get(key) ?? [];
    matches.push(entry);
    semantic.set(key, matches);
    if (data.book) {
      const items = chapters.get(data.book) ?? [];
      items.push(entry);
      chapters.set(data.book, items);
    }
    if (data.attachmentOf) {
      const items = attachmentLists.get(data.attachmentOf) ?? [];
      items.push(entry);
      attachmentLists.set(data.attachmentOf, items);
    }
    if (data.subject && data.topicId && data.topicLabel) {
      const id = `${data.subject}/${data.topicId}`;
      if (!topics.has(id)) topics.set(id, data.topicLabel);
    }
  }
  for (const [book, items] of chapters) {
    const orders = new Set<string>();
    for (const { data } of items) {
      if (data.order === undefined) continue;
      const key = `${data.groups.join('/')}:${data.order}`;
      if (orders.has(key)) throw new Error(`${data.book}: duplicate chapter order ${data.order} in ${data.groups.join('/') || 'book root'}`);
      orders.add(key);
    }
    const chapterOrder = byFile.get(book)?.data.chapterOrder ?? [];
    const rank = new Map<string, number>();
    chapterOrder.forEach((path, index) => {
      const parts = path.split('/');
      for (let length = 1; length <= parts.length; length++) {
        const prefix = parts.slice(0, length).join('/');
        if (!rank.has(prefix)) rank.set(prefix, index);
      }
    });
    items.sort((a, b) => compareChapters(a, b, rank));
  }

  function categoryCrumbs(section: ContentSection, { subject, topic, category }: Scope, inline = false): Crumb[] {
    const crumbs: Crumb[] = [{ label: navigation[section], href: sectionHref(section) }];
    if (subject) {
      crumbs.push({
        label: taxonomy[subject].label,
        href: inline ? `${sectionHref(section)}#${encodeURIComponent(catalogGroupId(subject))}` : categoryHref(section, { subject }),
      });
      if (topic) crumbs.push({
        label: topics.get(`${subject}/${topic}`) ?? titleFrom(topic),
        href: inline ? `${sectionHref(section)}#${encodeURIComponent(catalogGroupId(subject, topic))}` : categoryHref(section, { subject, topic }),
      });
    }
    if (category) crumbs.push({ label: personalCategories[category], href: categoryHref(section, { category }) });
    return crumbs;
  }

  function bookOf(entry: CatalogEntry) {
    return entry.data.book ? byFile.get(entry.data.book) : undefined;
  }

  function chaptersOf(entry: CatalogEntry) {
    return chapters.get(entry.data.file) ?? [];
  }

  function attachmentsOf(entry: CatalogEntry) {
    return attachmentLists.get(entry.data.file) ?? [];
  }

  function searchBodies(entry: CatalogEntry) {
    return [entry.body, ...attachmentsOf(entry).filter(({ data }) => ['pdf', 'xmind'].includes(data.format)).map(({ body }) => body)]
      .filter((body): body is string => Boolean(body));
  }

  const assignedRoutes = new Map<string, string>();
  function href(entry: CatalogEntry): string {
    const { data } = entry;
    if (data.attachmentOf || data.sharedAttachment) return fileHref(entry);
    const registered = assignedRoutes.get(entry.id);
    if (registered) return registered;
    const book = bookOf(entry);
    if (book) {
      const parts = data.groups.map(groupSlug);
      if (data.chapterKey.at(-1) !== 'index') parts.push(data.slug);
      const base = book.data.chapterBase === 'topic' || book.data.file.split('/').length === 4
        ? categoryHref(data.section, scopeOf(book)) : href(book);
      return base + encodePath((parts.length ? parts : [data.slug]).join('/')) + '/';
    }
    if (data.section === 'cv' && /^cv\/index\.[^.]+$/u.test(data.file)) return '/cv/';
    const scoped = data.section === 'blog' || data.section === 'cv' ? {} : scopeOf(entry);
    return `${categoryHref(data.section, scoped)}${encodePath(data.slug)}/`;
  }

  function crumbs(entry: CatalogEntry): Crumb[] {
    const book = bookOf(entry);
    if (book) return [
      ...crumbs(book).slice(0, -1), { label: book.data.title, href: href(book) },
      ...entry.data.groups.map((group) => ({ label: titleFrom(group) })),
      { label: entry.data.title },
    ];
    const scope = ['blog', 'cv'].includes(entry.data.section) ? {} : scopeOf(entry);
    return [...categoryCrumbs(entry.data.section, scope, true), { label: entry.data.title }];
  }

  const routeTable = new Map<string, { section: ContentSection; scope: Scope; entry?: CatalogEntry }>();
  const routeKey = (path: string) => decodeURIComponent(path).normalize('NFC').toLowerCase();
  function category(section: ContentSection, scope: Scope = {}) {
    const path = categoryHref(section, scope);
    if (!routeTable.has(path)) routeTable.set(path, { section, scope });
  }
  for (const section of catalogs) category(section);
  for (const categoryId of Object.keys(personalCategories) as PersonalCategory[]) {
    category('personal', { category: categoryId });
  }
  for (const entry of publicCatalog) {
    if (['blog', 'personal', 'cv'].includes(entry.data.section)) continue;
    const { subject, topic } = scopeOf(entry);
    if (subject) category(entry.data.section, { subject });
    if (subject && topic) category(entry.data.section, { subject, topic });
  }
  const usedRoutes = new Map([...routeTable.keys()].map((path) => [routeKey(path), path]));
  for (const entry of [...published].sort((a, b) => Number(!!a.data.book) - Number(!!b.data.book))) {
    let path = href(entry);
    if (usedRoutes.has(routeKey(path))) {
      const suffix = createHash('sha256').update(entry.data.file).digest('hex').slice(0, 12);
      path = path.replace(/\/$/u, '-' + suffix + '/');
      for (let count = 2; usedRoutes.has(routeKey(path)); count++) path = path.replace(/\/$/u, '-' + count + '/');
    }
    const key = routeKey(path);
    assignedRoutes.set(entry.id, path);
    usedRoutes.set(key, path);
    routeTable.set(path, { section: entry.data.section, scope: {}, entry });
  }

  function routes() {
    return [...routeTable].filter(([path]) => path !== '/cv/').map(([path, props]) => ({
      params: { path: decodeURIComponent(path.slice(1, -1)) },
      props,
    }));
  }

  function reference(entry: CatalogEntry, path: string) {
    const found = semantic.get(path);
    if (found?.length === 1) return found[0];
    if (/^[a-z][a-z-]*:/u.test(path) || path.includes('\\')) return;
    const resolved = posix.normalize(posix.join(posix.dirname(entry.data.file), path));
    return byFile.get(resolved) ?? ['.md', '.markdown', '.mdx'].map((ext) => byFile.get(resolved + '/index' + ext)).find(Boolean);
  }

  const anchorCache = new Map<string, Set<string>>();
  function resolveAnchor(target: CatalogEntry, raw: string) {
    if (!raw) return '';
    let anchor;
    try { anchor = decodeURIComponent(raw); } catch { return; }
    if (target.data.format !== 'markdown' || !target.rendered?.html) {
      return '#' + encodeURIComponent(headingSlug(anchor) || anchor);
    }
    let ids = anchorCache.get(target.id);
    if (!ids) {
      ids = fragmentIds(target.rendered.html);
      anchorCache.set(target.id, ids);
    }
    const match = [anchor, headingSlug(anchor)].find((option) => ids.has(option));
    return match ? '#' + encodeURIComponent(match) : undefined;
  }

  const wikiPrefix = '/__letzi_wiki__/';
  const forbidden = /[\\:\u0000-\u001f\u007f]/u;
  function resolveLink(entry: CatalogEntry, raw: string, forImage = false, report?: (issue: LinkIssue) => void,
      embed?: (target: CatalogEntry) => void): string | undefined {
    const fail = (reason: LinkIssue) => { report?.(reason); return undefined; };
    const url = raw.trim();
    if (!url) return fail('broken-link');
    if (/[\u0000-\u001f\u007f\\]/u.test(url) || url.startsWith('//')) return fail('blocked-link');
    if (/^https?:\/\//iu.test(url)) return embed ? fail('blocked-link') : url;
    if (!forImage && /^mailto:/iu.test(url)) return url;
    if (/^[a-z][a-z\d+.-]*:/iu.test(url)) return fail('blocked-link');
    const wiki = url.startsWith(wikiPrefix);
    let value = url;
    if (wiki) {
      try { value = decodeURIComponent(url.slice(wikiPrefix.length)); } catch { return fail('broken-link'); }
    }
    const hashAt = value.indexOf('#');
    const beforeHash = hashAt < 0 ? value : value.slice(0, hashAt);
    const anchor = hashAt < 0 ? '' : value.slice(hashAt + 1);
    const queryAt = beforeHash.indexOf('?');
    const path = queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt);
    const query = queryAt < 0 ? '' : beforeHash.slice(queryAt);
    let decoded: string;
    try { decoded = decodeURIComponent(path); } catch { if (wiki) decoded = path; else return fail('broken-link'); }
    if (forbidden.test(decoded) || decoded.startsWith('//')) return fail('blocked-link');
    if (anchor.startsWith('^')) return fail('unsupported-syntax');
    if (!decoded && anchor && !forImage) {
      return resolveAnchor(entry, anchor) ?? fail('broken-link');
    }
    if (!decoded) return fail('broken-link');

    if (decoded.startsWith('/') && !wiki) {
      if (decoded.split('/').some((part) => part === '..')) return fail('blocked-link');
      const canonical = decoded.replace(/\/?$/u, '/');
      const route = routeTable.get(path.replace(/\/?$/u, '/'));
      if (!forImage && (route || ['/', '/cv/'].includes(canonical))) {
        const fragment = route?.entry ? resolveAnchor(route.entry, anchor) : anchor ? '#' + anchor : '';
        return fragment === undefined ? fail('broken-link') : path.replace(/\/?$/u, '/') + query + fragment;
      }
      if (decoded.startsWith('/content-files/')) {
        const resource = byFile.get(decoded.slice('/content-files/'.length));
        if (resource && !isDocument(resource) && (!forImage || resource.data.format === 'image')) {
          return fileHref(resource) + query + (anchor ? '#' + anchor : '');
        }
        return fail('broken-link');
      }
    }

    const directory = posix.dirname(entry.data.file);
    const absolute = decoded.startsWith('/');
    const relativePath = decoded.replace(/^\/+/u, '');
    const explicitRelative = /^\.{1,2}(?:\/|$)/u.test(relativePath);
    const normalized = posix.normalize(absolute ? relativePath : posix.join(directory, relativePath));
    if (normalized === '..' || normalized.startsWith('../')) return fail('blocked-link');
    const accepts = (candidate: CatalogEntry) => embed ? candidate.data.format === 'xmind'
      : !forImage || candidate.data.format === 'image';
    function atFile(file: string) {
      const direct = byFile.get(file);
      if (direct && accepts(direct)) return [direct];
      const choices = [file, ...['.md', '.markdown', '.mdx'].flatMap((ext) => [file + ext, file + '/index' + ext])];
      return [...new Set(choices.flatMap((choice) => byLooseFile.get(lookupKey(choice)) ?? []).filter(accepts))];
    }
    let matches = atFile(normalized);
    // Copied notes may keep relative paths from their original nesting level.
    // Retry only explicit shared folders in the note's book and Library topic.
    if (!matches.length && forImage && relativePath.startsWith('../')) {
      const book = bookOf(entry);
      const shared = relativePath.replace(/^(?:\.\.\/)+/u, '');
      const [folder, ...parts] = shared.split('/');
      if (book && isSharedAttachmentFolder(folder) && parts.length && !parts.some((part) => part === '..')) {
        const bookPath = posix.dirname(book.data.file);
        for (const scope of [bookPath, posix.dirname(bookPath)]) {
          matches = atFile(posix.join(scope, shared)).filter(({ data }) => data.sharedAttachment);
          if (matches.length) break;
        }
      }
    }
    // Obsidian commonly stores paths relative to the imported folder instead of the note.
    if (!matches.length && !explicitRelative && !absolute) {
      for (let parent = posix.dirname(directory); parent !== '.'; parent = posix.dirname(parent)) {
        const candidate = posix.normalize(posix.join(parent, relativePath));
        if (candidate.startsWith('../') || candidate === '..') return fail('blocked-link');
        matches = atFile(candidate);
        if (matches.length) break;
      }
      if (!matches.length) matches = atFile(relativePath);
      if (!matches.length && !relativePath.includes('/')) {
        const named = (byName.get(lookupKey(relativePath)) ?? []).filter(accepts);
        for (let scope = directory; scope !== '.' && named.length; scope = posix.dirname(scope)) {
          matches = named.filter((item) => item.data.file.startsWith(scope + '/'));
          if (matches.length) break;
        }
        if (!matches.length) matches = named;
      }
    }
    if (matches.length > 1) return fail('ambiguous-link');
    if (!matches.length) return fail('broken-link');
    const target = matches[0];
    if (embed) {
      embed(target);
      return href(target);
    }
    const fragment = isDocument(target) ? resolveAnchor(target, anchor) : anchor ? '#' + encodeURIComponent(anchor) : '';
    return fragment === undefined ? fail('broken-link') : (forImage ? fileHref(target) : href(target)) + query + fragment;
  }

  function resolveXmindEmbed(entry: CatalogEntry, url: string): XmindEmbed | undefined {
    try {
      if (!/\.xmind(?:[?#]|$)/iu.test(decodeURIComponent(url))) return;
    } catch { return; }
    let embed: XmindEmbed | undefined;
    resolveLink(entry, url, true, undefined, (target) => {
      embed = { source: xmindDataHref(target), href: href(target), download: fileHref(target), title: target.data.title };
    });
    return embed;
  }

  const relations = new Map<string, Set<CatalogEntry>>();
  for (const entry of published) {
    for (const value of entry.data.related) {
      const target = reference(entry, value);
      if (!target || target === entry || target.data.attachmentOf || target.data.sharedAttachment) continue;
      const from = relations.get(entry.id) ?? new Set();
      const to = relations.get(target.id) ?? new Set();
      from.add(target);
      to.add(entry);
      relations.set(entry.id, from);
      relations.set(target.id, to);
    }
  }

  function chapterTree(book: CatalogEntry, current?: CatalogEntry) {
    const tree: ChapterLink[] = [];
    const childrenByGroup = new Map<string, ChapterLink>();
    for (const entry of chaptersOf(book)) {
      let children = tree;
      let key = '';
      for (const group of entry.data.groups) {
        key += '/' + group;
        let node = childrenByGroup.get(key);
        if (!node) {
          node = { label: titleFrom(group), children: [] };
          childrenByGroup.set(key, node);
          children.push(node);
        }
        children = node.children!;
      }
      const link = { label: entry.data.title, language: entry.data.language, href: href(entry), current: current?.id === entry.id };
      if (entry.data.chapterKey.at(-1) === 'index' && key) {
        Object.assign(childrenByGroup.get(key)!, link);
      } else {
        children.push(link);
      }
    }
    return tree;
  }

  return {
    publicCatalog, published, files, href, crumbs, routes, categoryCrumbs, attachmentsOf,
    bookOf, chaptersOf, chapterTree, resolveLink, resolveXmindEmbed, searchBodies,
    searchText: (entry: CatalogEntry) => searchableText(entry, crumbs(entry), searchBodies(entry)),
    relatedTo: (entry: CatalogEntry) => [...(relations.get(entry.id) ?? [])].sort(byRecent),
    cv: routeTable.get('/cv/')?.entry,
  };
}

function searchableText(entry: CatalogEntry, breadcrumb: Crumb[], bodies: string[]) {
  const data = entry.data;
  return [
    data.title, data.description, ...breadcrumb.map(({ label }) => label),
    data.subject && taxonomy[data.subject].label, data.topicLabel,
    ...data.tags.map(tagLabel), ...bodies,
  ].filter(Boolean).join(' ');
}

export { bookType };
