import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';

export type MindMapLine = {
  color?: string;
  width?: number;
  pattern?: 'solid' | 'dash' | 'dot' | 'dash-dot';
  shape?: 'straight' | 'elbow' | 'rounded-elbow' | 'curve';
};
export type MindMapImage = { src: string; width: number; height: number };

export type MindMapTopic = {
  id: string;
  title: string;
  notes?: string;
  image?: string;
  color?: string;
  fill?: string;
  border?: string;
  line: MindMapLine;
  detached?: boolean;
  children: MindMapTopic[];
};
export type MindMapSheet = {
  title: string;
  direction: 'left' | 'right' | 'both';
  root: MindMapTopic;
  relationships: { from: string; to: string; title?: string; line: MindMapLine }[];
};
export type MindMap = {
  sheets: MindMapSheet[];
  images: Record<string, MindMapImage>;
  thumbnail?: string;
  omittedImages: number;
};

export const maxSheets = 32;
export const maxTopics = 3000;
export const maxTopicDepth = 48;

function object(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};
}

function itemList(input: unknown): unknown[] {
  return Array.isArray(input) ? input : [];
}

export function plainText(input: unknown, length = 4000) {
  return typeof input === 'string' ? input.trim().slice(0, length) : '';
}

function htmlText(input: unknown) {
  if (typeof input !== 'string') return '';
  const walk = (node: DefaultTreeAdapterTypes.ChildNode, depth = 0): string => {
    if (depth > 48) return '';
    if ('value' in node && node.nodeName === '#text') return node.value;
    if ('tagName' in node && ['script', 'style', 'template'].includes(node.tagName)) return '';
    if ('childNodes' in node) return node.childNodes.map((child) => walk(child, depth + 1)).join(' ');
    return '';
  };
  return plainText(parseFragment(input.slice(0, 32000)).childNodes.map((node) => walk(node)).join(' '));
}

function color(input: unknown) {
  return typeof input === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/iu.test(input) ? input : undefined;
}

function lineStyle(properties: Record<string, unknown>, inherited: MindMapLine = {}): MindMapLine {
  const shape = plainText(properties['line-class'], 80).split('.').at(-1);
  const pattern = properties['line-pattern'];
  const width = /^(\d+(?:\.\d+)?)(pt|px)?$/u.exec(plainText(properties['line-width'], 20));
  return {
    width: width ? Math.min(12, Number(width[1]) * (width[2] === 'pt' ? 4 / 3 : 1)) : inherited.width,
    color: color(properties['line-color']) ?? inherited.color,
    shape: shape === 'straight' ? 'straight' : shape === 'elbow' ? 'elbow'
      : shape === 'roundedElbow' ? 'rounded-elbow' : shape === 'curve' || shape === 'bight' ? 'curve' : inherited.shape,
    pattern: pattern === 'solid' || pattern === 'dash' || pattern === 'dot' || pattern === 'dash-dot'
      ? pattern : inherited.pattern,
  };
}

export function xmindResourcePath(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('xap:')) return undefined;
  const raw = value.slice(4).replace(/^\/{1,2}(?=(?:resources|attachments)\/)/u, '');
  try {
    const path = decodeURIComponent(raw);
    return /^(?:resources|attachments)\/[^\\:\u0000-\u001f\u007f]+$/u.test(path)
      && path.split('/').every((part) => part && part !== '.' && part !== '..') ? path : undefined;
  } catch { return undefined; }
}

export function normalizeXmind(input: unknown): MindMapSheet[] {
  if (!Array.isArray(input) || !input.length || input.length > maxSheets) throw new Error('Invalid XMind sheet count');
  let count = 0;
  return input.map((value, index) => {
    const sheet = object(value);
    const theme = object(sheet.theme);
    const palette = plainText(object(object(theme.map).properties)['multi-line-colors'], 512)
      .split(/\s+/u).map(color).filter((entry): entry is string => !!entry);
    const topicIds = new Map<string, string>();
    function topicOf(value: unknown, depth = 0, branch = 0, detached = false, inherited?: MindMapLine): MindMapTopic {
      if (depth > maxTopicDepth || ++count > maxTopics) throw new Error('XMind topic limits exceeded');
      const topic = object(value);
      const sourceId = plainText(topic.id, 256);
      const id = String(count);
      if (sourceId && !topicIds.has(sourceId)) topicIds.set(sourceId, id);
      const defaults = object(object(theme[depth === 0 ? 'centralTopic' : depth === 1 ? 'mainTopic' : 'subTopic']).properties);
      const custom = object(object(topic.style).properties);
      const styles = { ...defaults, ...custom };
      const line = lineStyle(styles, inherited);
      line.color = color(custom['line-color']) ?? (depth ? palette[branch % palette.length] : undefined) ?? line.color;
      const lists = object(topic.children);
      const notes = object(topic.notes);
      const attributed = itemList(topic.attributedTitle).slice(0, 256).map((item) => plainText(object(item).text)).join('');
      const labels = itemList(topic.labels).slice(0, 32).map((item) => plainText(item, 256)).filter(Boolean);
      const caption = plainText(object(notes.plain).content) || htmlText(object(notes.html).content);
      const fill = styles['fill-pattern'] === 'none' ? undefined : color(styles['svg:fill'] ?? styles['fo:background-color']);
      const children: MindMapTopic[] = [];
      for (const kind of ['attached', 'detached', 'summary']) {
        for (const child of itemList(lists[kind])) {
          children.push(topicOf(child, depth + 1, depth ? branch : children.length, kind === 'detached', line));
        }
      }
      return {
        id, title: plainText(topic.title) || plainText(attributed),
        notes: [caption, labels.join(' · ')].filter(Boolean).join('\n\n') || undefined,
        image: xmindResourcePath(object(topic.image).src),
        fill, color: color(styles['fo:color']),
        border: color(styles['border-line-color']) ?? (depth ? palette[branch % palette.length] : undefined)
          ?? color(styles['line-color']),
        line, detached: detached || undefined,
        children,
      };
    }
    if (!sheet.rootTopic || typeof sheet.rootTopic !== 'object' || Array.isArray(sheet.rootTopic)) {
      throw new Error('Missing XMind root topic');
    }
    const root = topicOf(sheet.rootTopic);
    const kind = plainText(object(sheet.rootTopic).structureClass, 256);
    const direction = /(?:^|\.)left$/u.test(kind) ? 'left'
      : /(?:^|\.)(?:mindmap|map)(?:\.|$)/u.test(kind) && !kind.endsWith('.right') ? 'both' : 'right';
    const relationships = itemList(sheet.relationships).slice(0, maxTopics).flatMap((value) => {
      const relation = object(value);
      const from = topicIds.get(plainText(relation.end1Id, 256));
      const to = topicIds.get(plainText(relation.end2Id, 256));
      if (!from || !to || from === to) return [];
      return [{
        from, to, title: plainText(relation.title, 256) || undefined,
        line: lineStyle(object(object(relation.style).properties)),
      }];
    });
    return { title: plainText(sheet.title, 256) || ('Sheet ' + (index + 1)), direction, root, relationships };
  });
}

export function* mindMapTopics(topic: MindMapTopic): Generator<MindMapTopic> {
  yield topic;
  for (const child of topic.children) yield* mindMapTopics(child);
}
