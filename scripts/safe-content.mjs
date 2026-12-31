const allowed = new Map([
  ['p', ['lang']], ['details', ['open']], ['summary', []],
  ['div', ['class', 'lang']], ['header', []],
  ['Disclosure', ['label']], ['Equation', ['tex', 'number']], ['Callout', ['label']],
]);

export default function safeContent() {
  return (tree, file) => {
    function inspect(parent) {
      if (!parent.children) return;
      parent.children = parent.children.filter((node) => node.type !== 'html');
      for (const node of parent.children) {
        if (['mdxjsEsm', 'mdxFlowExpression', 'mdxTextExpression'].includes(node.type)) {
          file.fail('MDX code is disabled. Use Markdown or a supported component with literal attributes.', node);
        }
        if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
          const attributes = allowed.get(node.name);
          if (!attributes || node.attributes.some((attribute) =>
            attribute.type !== 'mdxJsxAttribute' || !attributes.includes(attribute.name) ||
            (typeof attribute.value !== 'string' && !(node.name === 'details' && attribute.name === 'open' && attribute.value === null))
          )) {
            file.fail('Unsupported MDX element or attribute. See CONTENT_GUIDE.md.', node);
          }
        }
        inspect(node);
      }
    }
    inspect(tree);
  };
}
