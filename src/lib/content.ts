import { getCollection, type CollectionEntry } from 'astro:content';
import { posix } from 'node:path';
import { catalogs, contentSections, navigation, sectionHref, type ContentSection } from '../config/site';
import { personalCategories, tags, taxonomy, type PersonalCategory, type Subject } from '../config/taxonomy';
import { bookType, encodePath, slugFrom, titleFrom } from './content-files';

export type CatalogEntry = CollectionEntry<'knowledge'>;
export type Scope = { subject?: Subject; topic?: string; category?: PersonalCategory };
export type Crumb = { label: string; href?: string };
export type ChapterLink = { label: string; href?: string; current?: boolean; children?: ChapterLink[] };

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
export const fileHref = ({ data }: CatalogEntry) =>
  `/content-files/${encodeURI(data.file).replace(/[#?]/g, (value) => encodeURIComponent(value))}`;

function compareChapters(a: CatalogEntry, b: CatalogEntry) {
  const left = a.data.chapterKey;
  const right = b.data.chapterKey;
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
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
  const published = files.filter(({ data }) => !data.attachmentOf);
  const byFile = new Map(files.map((entry) => [entry.data.file, entry]));
  const publicCatalog = published.filter(({ data }) => !data.book).sort(byRecent);
  const semantic = new Map<string, CatalogEntry[]>();
  const chapters = new Map<string, CatalogEntry[]>();
  const attachmentLists = new Map<string, CatalogEntry[]>();
  const topics = new Map<string, string>();

  for (const entry of files) {
    const { data } = entry;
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
  for (const items of chapters.values()) {
    const orders = new Set<string>();
    for (const { data } of items) {
      if (data.order === undefined) continue;
      const key = `${data.groups.join('/')}:${data.order}`;
      if (orders.has(key)) throw new Error(`${data.book}: duplicate chapter order ${data.order} in ${data.groups.join('/') || 'book root'}`);
      orders.add(key);
    }
    items.sort(compareChapters);
  }

  function categoryCrumbs(section: ContentSection, { subject, topic, category }: Scope): Crumb[] {
    const crumbs: Crumb[] = [{ label: navigation[section], href: sectionHref(section) }];
    if (subject) {
      crumbs.push({ label: taxonomy[subject].label, href: categoryHref(section, { subject }) });
      if (topic) crumbs.push({
        label: topics.get(`${subject}/${topic}`) ?? titleFrom(topic),
        href: categoryHref(section, { subject, topic }),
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
    return [entry.body, ...attachmentsOf(entry).filter(({ data }) => data.format === 'pdf').map(({ body }) => body)]
      .filter((body): body is string => Boolean(body));
  }

  function href(entry: CatalogEntry): string {
    const { data } = entry;
    if (data.attachmentOf) return fileHref(entry);
    const book = bookOf(entry);
    if (book) {
      const parts = data.groups.map(groupSlug);
      if (data.chapterKey.at(-1) !== 'index') parts.push(data.slug);
      return `${href(book)}${encodePath((parts.length ? parts : [data.slug]).join('/'))}/`;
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
    return [...categoryCrumbs(entry.data.section, scope), { label: entry.data.title }];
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
  for (const entry of published) {
    const path = href(entry);
    const key = routeKey(path);
    const conflict = usedRoutes.get(key);
    if (conflict) throw new Error(`Duplicate content route ${path} on ${entry.data.file} conflicts with ${conflict}`);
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
    return byFile.get(resolved) ?? byFile.get(resolved + '/index.md') ?? byFile.get(resolved + '/index.mdx');
  }

  function resolveLink(entry: CatalogEntry, raw: string, forImage = false): string | undefined {
    const url = raw.trim();
    if (!url || /[\u0000-\u001f\u007f\\]/u.test(url) || url.startsWith('//')) return;
    if (url.startsWith('#')) return forImage ? undefined : url;
    if (/^https?:\/\//iu.test(url)) return url;
    if (!forImage && /^mailto:/iu.test(url)) return url;
    if (/^[a-z][a-z\d+.-]*:/iu.test(url)) return;
    const path = url.split(/[?#]/u)[0];
    const suffix = url.slice(path.length);
    if (path.startsWith('/')) {
      const first = path.split('/')[1];
      if (contentSections.includes(first as ContentSection)) {
        const canonical = path.endsWith('/') ? path : path + '/';
        return routeTable.has(canonical) || canonical === '/cv/' ? canonical + suffix : undefined;
      }
      if (path.startsWith('/content-files/')) return;
      return url;
    }
    let decoded: string;
    try { decoded = decodeURIComponent(path); } catch { return; }
    const target = reference(entry, decoded);
    if (target && (!forImage || target.data.format === 'image')) {
      return (forImage ? fileHref(target) : href(target)) + suffix;
    }
  }

  const relations = new Map<string, Set<CatalogEntry>>();
  for (const entry of published) {
    for (const value of entry.data.related) {
      const target = reference(entry, value);
      if (!target || target === entry || target.data.attachmentOf) continue;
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
      if (entry.data.chapterKey.at(-1) === 'index' && key) {
        Object.assign(childrenByGroup.get(key)!, {
          label: entry.data.title, href: href(entry), current: current?.id === entry.id,
        });
      } else {
        children.push({ label: entry.data.title, href: href(entry), current: current?.id === entry.id });
      }
    }
    return tree;
  }

  return {
    publicCatalog, published, files, href, crumbs, routes, categoryCrumbs, attachmentsOf,
    bookOf, chaptersOf, chapterTree, resolveLink, searchBodies,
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
