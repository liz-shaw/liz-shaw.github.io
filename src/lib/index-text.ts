import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMdx from 'remark-mdx';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

type Node = { type: string; value?: string; alt?: string | null; children?: Node[] };
const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const mdx = markdown().use(remarkMdx);
const readable = new Set(['text', 'inlineCode', 'code', 'math', 'inlineMath', 'image', 'imageReference']);

export function indexText(source: string, isMdx: boolean) {
  const document = (isMdx ? mdx : markdown).parse(source);
  function collect(node: Node): string {
    if (readable.has(node.type)) return node.value ?? node.alt ?? '';
    return node.children?.map(collect).filter(Boolean).join(' ') ?? '';
  }
  return document.children.map(collect).filter(Boolean).join('\n\n');
}
