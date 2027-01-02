import { parser } from 'sax';

type Element = {
  name: string;
  attrs: Record<string, string>;
  parts: (Element | string)[];
};

function readXml(bytes: Buffer) {
  let count = 0;
  const stack: Element[] = [];
  const doc: Element = { name: '', attrs: {}, parts: [] };
  const xml = parser(true, { strictEntities: true });
  xml.ondoctype = () => { throw new Error('XMind XML declarations are not allowed'); };
  xml.onopentag = ({ name, attributes }) => {
    if (++count > 24000 || stack.length > 160) throw new Error('XMind XML limits exceeded');
    const element = { name: name.split(':').at(-1)!, attrs: attributes, parts: [] };
    (stack.at(-1) ?? doc).parts.push(element);
    stack.push(element);
  };
  xml.onclosetag = () => { stack.pop(); };
  xml.ontext = xml.oncdata = (text) => stack.at(-1)?.parts.push(text);
  xml.write(bytes).close();
  return doc;
}

function children(element: Element | undefined, name: string) {
  return element?.parts.filter((part): part is Element => typeof part !== 'string' && part.name === name) ?? [];
}

const child = (element: Element | undefined, name: string) => children(element, name)[0];
const text = (element: Element | undefined): string => element?.parts.map((part) =>
  typeof part === 'string' ? part : ['style', 'script'].includes(part.name) ? '' : text(part),
).join('') ?? '';

export function fromLegacyXmind(content: Buffer, styles?: Buffer) {
  const doc = child(readXml(content), 'xmap-content');
  const styleDoc = styles ? child(readXml(styles), 'xmap-styles') : undefined;
  const styleSections = [doc, styleDoc].flatMap((root) =>
    ['styles', 'automatic-styles', 'master-styles', 'default-styles'].flatMap((name) => children(root, name)),
  );
  const styleMap = new Map(styleSections.flatMap((section) => children(section, 'style')).map((style) =>
    [style.attrs.id, (child(style, 'topic-properties') ?? child(style, 'relationship-properties'))?.attrs],
  ));

  function topicOf(topic: Element): unknown {
    const notes = child(topic, 'notes');
    const image = child(topic, 'img') ?? child(topic, 'image');
    const topics = children(child(topic, 'children'), 'topics');
    const branch = (kind: string) => topics.filter(({ attrs }) => (attrs.type ?? 'attached') === kind)
      .flatMap((group) => children(group, 'topic')).map(topicOf);
    return {
      id: topic.attrs.id,
      title: text(child(topic, 'title')),
      structureClass: topic.attrs['structure-class'],
      style: { properties: styleMap.get(topic.attrs['style-id']) },
      notes: { plain: { content: text(child(notes, 'plain')) || text(child(notes, 'html')) } },
      labels: children(child(topic, 'labels'), 'label').map(text),
      image: { src: image?.attrs['xhtml:src'] ?? image?.attrs['xlink:href'] ?? image?.attrs.src },
      children: { attached: branch('attached'), detached: branch('detached'), summary: branch('summary') },
    };
  }

  return children(doc, 'sheet').map((sheet) => {
    const root = child(sheet, 'topic');
    return {
      title: text(child(sheet, 'title')),
      rootTopic: root && topicOf(root),
      relationships: children(child(sheet, 'relationships'), 'relationship').map((edge) => ({
        end1Id: edge.attrs.end1,
        end2Id: edge.attrs.end2,
        title: text(child(edge, 'title')),
        style: { properties: styleMap.get(edge.attrs['style-id']) },
      })),
    };
  });
}
