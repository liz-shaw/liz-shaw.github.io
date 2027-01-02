import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, realpath, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

const root = fileURLToPath(new URL('../', import.meta.url));
const cache = join(root, '.astro');
const fixtureRoot = join(root, 'tests', 'fixtures', 'markdown');
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aYGkAAAAASUVORK5CYII=', 'base64');
await mkdir(cache, { recursive: true });
const project = await mkdtemp(join(cache, 'compatibility-test-'));

function elements(html) {
  const result = [];
  function visit(node) {
    if (node.tagName) result.push([node.tagName, Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]))]);
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(parse(html));
  return result;
}

try {
  await Promise.all(['astro.config.mjs', 'package.json', 'tsconfig.json', 'public', 'scripts', 'src']
    .map((name) => cp(join(root, name), join(project, name), { recursive: true })));
  const imports = join(project, 'src', 'content', 'public', 'library', 'computer-science', 'compatibility');
  await cp(fixtureRoot, imports, { recursive: true });
  for (const [folder, attachments] of [['typora', 'pics'], ['obsidian', 'images']]) {
    const path = join(imports, folder, attachments);
    await mkdir(path);
    await writeFile(join(path, '共享 图.png'), image);
  }
  const outside = join(project, 'outside');
  const privateMarker = 'outside-root-file-content-should-never-be-published';
  await mkdir(outside);
  await writeFile(join(outside, 'outside-root-fixture.md'), privateMarker);
  await symlink(outside, join(imports, 'obsidian', '隔离链接'), process.platform === 'win32' ? 'junction' : 'dir');
  const trackedFixtures = ['typora/入门/量子 草稿.md', 'obsidian/入口.md'];
  const before = await Promise.all(trackedFixtures.map((file) => readFile(join(imports, file))));

  const build = spawnSync(process.execPath, [join(root, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build'], {
    cwd: project, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  });
  assert.ifError(build.error);
  assert.equal(build.status, 0, build.stdout + build.stderr);
  const dist = join(project, 'dist');
  const read = (file) => readFile(join(dist, file), 'utf8');
  const base = 'library/computer-science/compatibility/';
  const typora = await read(base + 'typora/入门/量子-草稿/index.html');
  const obsidian = await read(base + 'obsidian/入口/index.html');
  const attributes = (html, tag, key) => elements(html).filter(([name, attrs]) => name === tag && key in attrs)
    .map(([, attrs]) => attrs);
  const links = (html) => attributes(html, 'a', 'href').map(({ href }) => decodeURIComponent(href));
  const hasAsset = (html, suffix) => attributes(html, 'img', 'src')
    .some(({ src }) => decodeURIComponent(src).endsWith(suffix));

  assert.ok(hasAsset(typora, 'typora/pics/共享 图.png'));
  const typoraImage = attributes(typora, 'img', 'src').find(({ alt }) => alt === 'Typora HTML 图片');
  assert.equal(typoraImage?.width, '180');
  assert.ok(!typoraImage.style && !typoraImage.onclick);
  assert.ok(links(typora).some((link) => link.endsWith('/typora/进阶/目标/#中文-标题')));
  assert.equal((typora.match(/class="katex"/gu) ?? []).length, 4, 'Typora and standard math delimiters');
  assert.match(typora, /class="astro-code/u);
  assert.match(typora, /<table[ >]/u);
  assert.match(typora, /type="checkbox"/u);
  assert.match(typora, /脚注内容/u);
  assert.ok(links(typora).some((link) => link.startsWith('#') && link.includes('fn')));

  assert.ok(links(obsidian).some((link) => link.endsWith('/obsidian/子目录/目标/')));
  assert.ok(links(obsidian).some((link) => link.endsWith('/obsidian/子目录/目标/#多词-heading')));
  assert.ok(links(obsidian).includes('#本页-标题'));
  const embed = attributes(obsidian, 'img', 'src').find(({ src }) => decodeURIComponent(src).endsWith('obsidian/images/共享 图.png'));
  assert.equal(embed?.width, '160');
  assert.equal(embed.height, '80');
  assert.ok(attributes(obsidian, 'details', 'data-callout').some((attrs) => attrs['data-callout'] === 'tip' && 'open' in attrs));
  assert.ok(attributes(obsidian, 'details', 'data-callout').some((attrs) => attrs['data-callout'] === 'warning' && !('open' in attrs)));
  assert.match(obsidian, /data-letzi-mermaid="true"/u);
  assert.match(obsidian, /mindmap/u);
  assert.match(obsidian, /<code>\[\[原样代码\]\]<\/code>/u);
  assert.match(obsidian, /<code>%%原样代码%%<\/code>/u);
  assert.ok(!/hidden-comment-marker|C:\/outside-root-fixture|(?:\.\.\/){5}outside-root-fixture/u.test(obsidian),
    'Unpublished comments and blocked destinations must be absent from HTML');
  assert.deepEqual(await readFile(join(dist, 'content-files', base, 'obsidian', 'images', '共享 图.png')), image);

  const report = JSON.parse(await readFile(join(project, '.astro', 'markdown-compatibility.json'), 'utf8'));
  for (const kind of ['classification', 'duplicate-filename', 'broken-link', 'blocked-link', 'ambiguous-link', 'unsupported-syntax']) {
    assert.ok(report.some((entry) => entry.kind === kind), `missing diagnostic ${kind}`);
  }
  assert.ok(report.some(({ detail }) => detail.includes('Mermaid')));
  assert.ok(report.some(({ file, detail }) => file?.endsWith('隔离链接') && detail.includes('Symbolic link')));
  assert.ok(report.some(({ file, detail }) => file?.endsWith('无效 YAML.md') && detail.includes('Invalid YAML')));
  assert.ok(report.some(({ file, detail }) => file?.endsWith('obsidian/index.md') && detail.includes('using book')));
  const indexed = await read('search-index.json');
  assert.ok(!/hidden-comment-marker|未发布|invalid-yaml-note-marker/u.test(indexed), 'Unpublished content must be absent from the index');
  assert.ok(JSON.parse(indexed).every(({ href }) => !/\/content-files\/|共享-图/u.test(decodeURIComponent(href))),
    'Shared attachments must not be indexed as catalog entries');
  assert.doesNotMatch(indexed + obsidian + JSON.stringify(report), new RegExp(privateMarker, 'u'));
  const paths = await readdir(dist, { recursive: true });
  assert.ok(paths.every((path) => !/markdown-compatibility\.json|(^|[\\/])(?:cache|\.obsidian|隔离链接|未发布|outside-root-fixture)([\\/]|$)/u.test(path)));
  assert.equal(paths.filter((path) => path.includes('共享 图.png')).length, 2);

  const book = 'library/computer-science/quantum-computing/';
  const quantumPages = paths.map((path) => path.split(sep).join('/')).filter((path) => path.startsWith(book));
  const quantum = await read(quantumPages.find((path) => path.endsWith('/量子搜索算法工作原理/index.html')));
  assert.ok(hasAsset(quantum, 'quantum computing/pics/search_route.png'));
  assert.ok((await stat(join(dist, 'content-files', 'library/computer-science/quantum computing/pics/search_route.png'))).isFile());
  const introduction = await read(quantumPages.find((path) => path.endsWith('/给好奇者的量子计算/index.html')));
  assert.match(introduction, /class="katex-display"/u, 'Standalone double-dollar math inside chapter lists is displayed');
  for (const image of ['image-20260318073141066.png', 'image-20260318073619227.png']) {
    assert.ok(hasAsset(introduction, `quantum computing/pics/${image}`));
  }
  await assert.rejects(stat(join(dist, book, 'search-route')), { code: 'ENOENT' });
  assert.deepEqual(await Promise.all(trackedFixtures.map((file) => readFile(join(imports, file)))), before);
  console.log('Markdown compatibility passed: Typora, Obsidian, standard Markdown, public content boundary, and quantum computing.');
} finally {
  const candidate = relative(await realpath(cache), await realpath(project));
  if (!candidate.startsWith('compatibility-test-') || candidate.includes(sep) || isAbsolute(candidate)) {
    throw new Error('Refusing to remove an unexpected test directory');
  }
  await rm(project, { recursive: true, force: true });
}
