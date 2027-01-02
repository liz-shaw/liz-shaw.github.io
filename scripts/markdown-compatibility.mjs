import { parseFragment } from 'parse5';
import { renderMermaidSVG } from 'beautiful-mermaid';

const wiki = /(!?)\[\[([^\]\r\n]+)\]\]/gu;
const spacedLink = /(!?)\[([^\][\r\n]*)\]\(([^()\r\n]+[ \t][^()\r\n]+)\)/gu;
const rasterImage = /\.(?:png|jpe?g|webp|gif|avif)(?:[?#]|$)/iu;
const text = (value) => ({ type: 'text', value });

function wikiNode(match, report, original) {
  const [full, embed, spec] = match;
  if (original.includes('\\' + full)) return text(full);
  const [target, alias] = [spec.split('|', 1)[0].trim(), spec.slice(spec.indexOf('|') + 1).trim()];
  if (!target) return text(full);
  const custom = spec.includes('|') ? alias : undefined;
  const url = '/__letzi_wiki__/' + encodeURIComponent(target);
  const label = target.split('/').at(-1).replace(/\.(?:mdx?|markdown)$/iu, '');
  if (embed && (rasterImage.test(target) || /\.xmind$/iu.test(target))) {
    const size = custom?.match(/^([1-9]\d{0,3})(?:x([1-9]\d{0,3}))?$/u);
    return { type: 'image', url, alt: size ? label : custom || label,
      ...(size && { data: { hProperties: { width: size[1], ...(size[2] && { height: size[2] }) } } }) };
  }
  if (embed) report('Note or non-image transclusion was converted to a link.');
  return { type: 'link', url, children: [text(custom || label)] };
}

function tokenize(node, source, report) {
  const result = [];
  const original = node.position ? source.slice(node.position.start.offset, node.position.end.offset) : '';
  const matches = [...node.value.matchAll(wiki), ...node.value.matchAll(spacedLink)]
    .sort((a, b) => a.index - b.index);
  let cursor = 0;
  for (const match of matches) {
    if (match.index < cursor) continue;
    let replacement;
    if (match.length === 3) replacement = wikiNode(match, report, original);
    else {
      const dest = match[3].trim();
      if (/[:<>"']/u.test(dest) || !/\.[\p{L}\p{N}]{1,12}(?:[?#].*)?$/u.test(dest)) continue;
      const url = dest.replace(/[ \t]/gu, '%20');
      replacement = match[1] ? { type: 'image', url, alt: match[2] }
        : { type: 'link', url, children: [text(match[2])] };
    }
    if (match.index > cursor) result.push(text(node.value.slice(cursor, match.index)));
    result.push(replacement);
    cursor = match.index + match[0].length;
  }
  if (!result.length) return [node];
  if (cursor < node.value.length) result.push(text(node.value.slice(cursor)));
  return result;
}

function callout(node) {
  const paragraph = node.children?.[0];
  const first = paragraph?.type === 'paragraph' && paragraph.children?.[0];
  const marker = first?.type === 'text' && first.value.match(/^\[!([a-z][\w-]*)\]([+-]?)([^\r\n]*)(?:\r?\n|$)/iu);
  if (!marker) return;
  const [, type, fold, title] = marker;
  const label = title.trim() || (type[0].toUpperCase() + type.slice(1).replace(/-/gu, ' '));
  first.value = first.value.slice(marker[0].length);
  if (!first.value) paragraph.children.shift();
  if (!paragraph.children.length) node.children.shift();
  node.data = { hName: fold ? 'details' : 'aside', hProperties: {
    className: ['letzi-callout'], dataCallout: type.toLowerCase(), ...(fold === '+' && { open: true }),
  } };
  node.children.unshift({ type: 'paragraph', data: {
    hName: fold ? 'summary' : 'p', hProperties: { className: ['letzi-callout-title'] },
  }, children: [text(label)] });
}

function typoraImage(node) {
  if (!/^<img\b[^>]*\/?>$/isu.test(node.value.trim())) return;
  const tree = parseFragment(node.value.trim());
  const element = tree.childNodes[0];
  if (tree.childNodes.length !== 1 || element?.tagName !== 'img') return;
  const props = new Map(element.attrs.map(({ name, value }) => [name, value]));
  if (!props.get('src')) return;
  const sizing = Object.fromEntries(['width', 'height']
    .filter((key) => /^[1-9]\d{0,3}$/u.test(props.get(key) ?? '')).map((key) => [key, props.get(key)]));
  return { type: 'image', url: props.get('src'), alt: props.get('alt') ?? '', data: { hProperties: sizing } };
}

function alignStandaloneMath(node, source) {
  const { start, end } = node.position;
  if (start.line !== end.line || !/^\$\$(?!\$)/u.test(source.slice(start.offset, end.offset))) return;
  const before = source.slice(source.lastIndexOf('\n', start.offset - 1) + 1, start.offset);
  const newline = source.indexOf('\n', end.offset);
  const after = source.slice(end.offset, newline === -1 ? source.length : newline);
  if (/^[ \t]*(?:(?:>[ \t]*|(?:[-+*]|\d+[.)])[ \t]+))*$/u.test(before) && /^[\s\u200b]*$/u.test(after)) {
    node.data.hProperties.className = ['language-math', 'math-display'];
  }
}

function mermaid(node, report) {
  const code = node.value;
  try {
    if (code.length > 16000 || /(?:^\s*(?:click|link|links)\s|%%\{|<\s*(?:script|iframe|img)\b|\b(?:file|javascript|data):)/imu.test(code)) {
      throw new Error('unsupported');
    }
    const svg = renderMermaidSVG(code, { bg: '#ffffff', fg: '#243046' });
    return { type: 'paragraph', children: [{ type: 'image',
      url: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
      alt: 'Mermaid diagram', data: { hProperties: { dataLetziMermaid: 'true', className: ['letzi-mermaid'] } },
    }] };
  } catch {
    report('Mermaid diagram could not be rendered safely; its source is shown.');
    node.lang = 'text';
    return node;
  }
}

export default function markdownCompatibility() {
  return (tree, file) => {
    if (file.extname === '.mdx') {
      // Keep a binary embed out of Astro's MDX image import pipeline. The same
      // public-content resolver used for wiki links resolves this URL at render time.
      function rewrite(parent) {
        if ((parent.type === 'image' || parent.type === 'definition')
            && !/^(?:[a-z][\w+.-]*:|\/\/)/iu.test(parent.url)
            && /\.xmind(?:[?#]|$)/iu.test(parent.url)) {
          parent.url = '/__letzi_wiki__/' + encodeURIComponent(parent.url);
        }
        parent.children?.forEach(rewrite);
      }
      rewrite(tree);
      return;
    }
    const issues = [];
    const source = String(file.value);
    function walk(parent) {
      if (!parent.children) return;
      parent.children = parent.children.flatMap((node) => {
        const report = (detail) => issues.push({ detail, line: node.position?.start.line });
        if (node.type === 'text' && !['link', 'linkReference', 'imageReference'].includes(parent.type)) {
          return tokenize(node, source, report);
        }
        if (node.type === 'inlineMath' && node.position && node.data?.hProperties) alignStandaloneMath(node, source);
        if (node.type === 'code' && node.lang?.toLowerCase() === 'mermaid') return [mermaid(node, report)];
        if (node.type === 'html') {
          const image = typoraImage(node);
          if (image) return [parent.type === 'root' ? { type: 'paragraph', children: [image] } : image];
          report('Raw HTML was removed; use Markdown or a supported image tag.');
        }
        if (node.type === 'blockquote') callout(node);
        if (!['link', 'linkReference'].includes(node.type)) walk(node);
        return [node];
      });
    }
    walk(tree);
    if (issues.length && file.data.astro?.frontmatter) file.data.astro.frontmatter.letziSyntaxIssues = issues;
  };
}
