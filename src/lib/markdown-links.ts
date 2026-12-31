import { parseFragment, serialize, type DefaultTreeAdapterTypes } from 'parse5';

type Node = DefaultTreeAdapterTypes.ChildNode | DefaultTreeAdapterTypes.DocumentFragment;

export function resolveMarkdownLinks(html: string, resolve: (url: string, image?: boolean) => string | undefined) {
  const tree = parseFragment(html);
  function visit(node: Node) {
    if ('tagName' in node && (node.tagName === 'a' || node.tagName === 'img')) {
      const image = node.tagName === 'img';
      const key = image ? 'src' : 'href';
      const attribute = node.attrs.find((attr) => attr.name === key);
      if (attribute) {
        const url = resolve(attribute.value, image);
        if (url) attribute.value = url;
        else {
          const fallback = image ? node.attrs.find((attr) => attr.name === 'alt')?.value : undefined;
          node.tagName = 'span';
          node.nodeName = 'span';
          node.attrs = node.attrs.filter((attr) => attr.name === 'id');
          if (fallback) node.childNodes = [{ nodeName: '#text', value: fallback, parentNode: node }];
        }
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  }
  visit(tree);
  return serialize(tree);
}
