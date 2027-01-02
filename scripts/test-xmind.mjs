import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { readXmind, xmindIndexText, XmindProtectedFile } from '../src/lib/xmind-preview.ts';

const folder = await mkdtemp(join(tmpdir(), 'letzi-xmind-test-'));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aYGkAAAAASUVORK5CYII=', 'base64');
async function archive(name, entries) {
  const path = join(folder, name + '.xmind');
  await writeFile(path, zipSync(Object.fromEntries(Object.entries(entries).map(([key, value]) =>
    [key, typeof value === 'string' ? strToU8(value) : value],
  ))));
  return path;
}

try {
  const modern = JSON.stringify([{ title: 'First sheet', rootTopic: {
    id: 'root', title: '根节点', structureClass: 'org.xmind.ui.logic.right',
    children: { attached: [{ id: 'child', title: '<script>Literal topic</script>', notes: {
      html: { content: '<p>searchable note</p><script>never-index-this-script</script>' },
    }, style: { properties: { 'svg:fill': '#723456', 'fo:color': '#fff' } }, image: { src: 'xap:resources/sample.png' } },
    { id: 'image-only', title: '  ', style: { properties: {
      'line-class': 'org.xmind.branchConnection.roundedElbow', 'line-pattern': 'dash', 'line-width': '3pt',
    } }, image: { src: 'xap:resources/sample.png' } }],
    detached: [{ id: 'other', title: 'Floating topic', image: { src: 'https://not-used.invalid/remote.png' } }] },
  }, relationships: [{ end1Id: 'child', end2Id: 'other', title: 'cross-link' }] }, {
    title: 'Second sheet', rootTopic: { title: 'Another root' },
  }]);
  const current = await archive('modern', { 'content.json': modern, 'resources/sample.png': png });
  const map = await readXmind(current, true);
  assert.equal(map.sheets.length, 2);
  const [child, imageOnly, other] = map.sheets[0].root.children;
  assert.equal(child.title, '<script>Literal topic</script>');
  assert.equal(child.fill, '#723456');
  assert.match(map.images[child.image].src, /^data:image\/png;base64,/u);
  assert.equal(map.images[child.image].width, 1);
  assert.equal(map.images[child.image].height, 1);
  assert.equal(imageOnly.title, '');
  assert.deepEqual(imageOnly.line, { color: undefined, shape: 'rounded-elbow', pattern: 'dash', width: 4 });
  assert.equal(other.image, undefined);
  assert.equal(other.detached, true);
  assert.deepEqual(map.sheets[0].relationships.map(({ from, to }) => [from, to]), [[child.id, other.id]]);
  const index = await xmindIndexText(current);
  assert.match(index, /根节点/u);
  assert.match(index, /searchable note/u);
  assert.doesNotMatch(index, /never-index-this-script/u);
  assert.doesNotMatch(index, /Untitled topic/u);

  const xml = '<xmap-content xmlns:xhtml="http://www.w3.org/1999/xhtml"><sheet><title>旧版</title>' +
    '<topic id="a" style-id="main"><title>Legacy root</title><xhtml:img xhtml:src="xap:attachments/p.png"/>' +
    '<children><topics type="attached"><topic id="b"><title>Legacy child</title><notes>' +
    '<plain><![CDATA[旧版备注]]></plain></notes></topic></topics></children></topic>' +
    '<relationships><relationship end1="a" end2="b"><title>Legacy edge</title></relationship></relationships>' +
    '</sheet></xmap-content>';
  const legacy = await archive('legacy', { 'content.xml': xml, 'attachments/p.png': png,
    'styles.xml': '<xmap-styles><styles><style id="main"><topic-properties svg:fill="#abc"/></style></styles></xmap-styles>',
  });
  const old = await readXmind(legacy, true);
  assert.equal(old.sheets[0].root.fill, '#abc');
  assert.equal(old.sheets[0].root.children[0].notes, '旧版备注');
  assert.equal(old.sheets[0].relationships[0].title, 'Legacy edge');
  assert.match(old.images['attachments/p.png'].src, /^data:image\/png;base64,/u);

  await assert.rejects(readXmind(await archive('unsafe-path', { 'content.json': modern, '../file': 'invalid' })),
    /invalid relative path/iu);
  await assert.rejects(readXmind(await archive('oversized', { 'content.json': ' '.repeat(2 * 1024 * 1024 + 1) })),
    /size limit/u);
  await assert.rejects(readXmind(await archive('doctype', { 'content.xml': '<!DOCTYPE xmap-content>' + xml })),
    /declarations are not allowed/u);
  await assert.rejects(readXmind(await archive('protected', {
    'content.json': Uint8Array.of(255, 254, 253),
    'manifest.json': '{"password-hint":""}',
  })), XmindProtectedFile);
  const invalid = await readXmind(await archive('invalid-image', {
    'content.json': modern, 'resources/sample.png': '<svg xmlns="http://www.w3.org/2000/svg"/>',
  }), true);
  assert.equal(invalid.omittedImages, 1);
  assert.deepEqual(Object.keys(invalid.images), []);

  for (const path of process.argv.slice(2)) {
    const real = await readXmind(path, true);
    assert(real.sheets.every(({ root }) => root.title));
    console.log(path + ': ' + real.sheets.length + ' sheets, ' + Object.keys(real.images).length + ' node images, ' +
      real.sheets.reduce((count, { relationships }) => count + relationships.length, 0) + ' relationships');
  }
  console.log('XMind parser checks passed.');
} finally {
  await rm(folder, { recursive: true, force: true });
}
