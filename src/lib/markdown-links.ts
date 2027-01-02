import { defaultTreeAdapter, html as parseHtml, parseFragment, serialize, type DefaultTreeAdapterTypes } from 'parse5';

type Node = DefaultTreeAdapterTypes.ChildNode | DefaultTreeAdapterTypes.DocumentFragment;
export type LinkIssue = 'broken-link' | 'ambiguous-link' | 'blocked-link' | 'unsupported-syntax';
export type XmindEmbed = { source: string; href: string; download: string; title: string };

export function fragmentIds(html: string) {
  const ids = new Set<string>();
  function visit(node: Node) {
    if ('attrs' in node) {
      const id = node.attrs.find((attr) => attr.name === 'id')?.value;
      if (id) ids.add(id);
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  }
  visit(parseFragment(html));
  return ids;
}

export function resolveMarkdownLinks(html: string, resolve: (url: string, image: boolean,
    report: (kind: LinkIssue) => void) => string | undefined, source?: string,
    resolveEmbed?: (url: string) => XmindEmbed | undefined) {
  const tree = parseFragment(html);
  function visit(node: Node) {
    if ('tagName' in node && (node.tagName === 'a' || node.tagName === 'img')) {
      const image = node.tagName === 'img';
      const key = image ? 'src' : 'href';
      const attribute = node.attrs.find((attr) => attr.name === key);
      if (attribute) {
        if (image && node.attrs.some((attr) => attr.name === 'data-letzi-mermaid' && attr.value === 'true')
            && /^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/u.test(attribute.value)) return;
        const embed = image && resolveEmbed?.(attribute.value);
        if (embed) {
          const title = node.attrs.find((attr) => attr.name === 'alt')?.value || embed.title;
          node.tagName = node.nodeName = 'letzi-xmind';
          node.attrs = [
            { name: 'data-source', value: embed.source }, { name: 'data-title', value: title },
          ];
          const link = defaultTreeAdapter.createElement('a', parseHtml.NS.HTML, [{ name: 'href', value: embed.href }]);
          defaultTreeAdapter.insertText(link, title);
          const download = defaultTreeAdapter.createElement('a', parseHtml.NS.HTML, [
            { name: 'href', value: embed.download }, { name: 'download', value: '' },
          ]);
          defaultTreeAdapter.insertText(download, 'Download XMind');
          node.childNodes = [];
          defaultTreeAdapter.appendChild(node, link);
          defaultTreeAdapter.insertText(node, ' ');
          defaultTreeAdapter.appendChild(node, download);
          return;
        }
        let reason = 'broken-link';
        const url = resolve(attribute.value, image, (code) => { reason = code; });
        if (url) attribute.value = url;
        else {
          const fallback = reason === 'blocked-link' ? 'Unavailable local reference'
            : image ? node.attrs.find((attr) => attr.name === 'alt')?.value || 'Image unavailable' : undefined;
          node.tagName = 'span';
          node.nodeName = 'span';
          node.attrs = node.attrs.filter((attr) => attr.name === 'id');
          node.attrs.push({ name: 'data-letzi-issue', value: reason });
          if (source) node.attrs.push({ name: 'data-letzi-source', value: source });
          if (reason !== 'blocked-link') {
            node.attrs.push({ name: 'data-letzi-target', value: attribute.value.slice(0, 512) });
          }
          if (fallback) node.childNodes = [{ nodeName: '#text', value: fallback, parentNode: node }];
        }
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  }
  visit(tree);
  return serialize(tree);
}
