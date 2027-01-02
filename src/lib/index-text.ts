import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMdx from 'remark-mdx';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

type Node = { type: string; value?: string; alt?: string | null; children?: Node[];
  position?: { start: { offset?: number }; end: { offset?: number } } };
const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const mdx = markdown().use(remarkMdx);
const readable = new Set(['text', 'inlineCode', 'code', 'math', 'inlineMath', 'image', 'imageReference']);

export function normalizeImportedMarkdown(source: string) {
  const ranges: [number, number][] = [];
  function protect(node: Node) {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (['code', 'inlineCode', 'math', 'inlineMath', 'html', 'definition'].includes(node.type)
        && start !== undefined && end !== undefined) ranges.push([start, end]);
    else node.children?.forEach(protect);
  }
  protect(markdown.parse(source));
  const contains = (at: number) => ranges.some(([start, end]) => at >= start && at < end);
  const edits: { start: number; end: number; value: string }[] = [];
  let comment: number | undefined;
  for (const match of source.matchAll(/(?<!\\)%%/gu)) {
    if (contains(match.index)) continue;
    if (comment === undefined) comment = match.index;
    else {
      const end = match.index + 2;
      edits.push({ start: comment, end, value: source.slice(comment, end).replace(/[^\r\n]/gu, '') });
      ranges.push([comment, end]);
      comment = undefined;
    }
  }
  if (comment !== undefined) {
    edits.push({ start: comment, end: source.length, value: source.slice(comment).replace(/[^\r\n]/gu, '') });
    ranges.push([comment, source.length]);
  }
  for (const [pattern, display] of [
    [/(?<!\\)\\\(([^\r\n]+?)\\\)/gu, false],
    [/^[ \t]{0,3}\\\[([\s\S]*?)\\\][ \t]*(?=\r?$)/gmu, true],
  ] as const) {
    for (const match of source.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      if (ranges.some(([left, right]) => start < right && end > left)) continue;
      const value = display ? '$$\n' + match[1].trim() + '\n$$' : '$' + match[1].trim() + '$';
      edits.push({ start, end, value });
      ranges.push([start, end]);
    }
  }
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    source = source.slice(0, edit.start) + edit.value + source.slice(edit.end);
  }
  return source;
}

export function indexText(source: string, isMdx: boolean) {
  const document = (isMdx ? mdx : markdown).parse(source);
  function collect(node: Node): string {
    if (readable.has(node.type)) return node.value ?? node.alt ?? '';
    return node.children?.map(collect).filter(Boolean).join(' ') ?? '';
  }
  return document.children.map(collect).filter(Boolean).join('\n\n');
}
