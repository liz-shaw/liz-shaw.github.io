import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

const origin = 'https://letzi.invalid';

function inspect(node, ids, links, duplicateIds) {
  const id = node.attrs?.find((attribute) => attribute.name === 'id')?.value;
  if (id) {
    if (ids.has(id)) duplicateIds.add(id);
    ids.add(id);
  }
  if (node.tagName === 'a' || node.tagName === 'link') {
    const href = node.attrs.find((attribute) => attribute.name === 'href')?.value;
    if (href) links.push(href);
  }
  if (['img', 'script', 'source', 'iframe', 'audio', 'video'].includes(node.tagName)) {
    const src = node.attrs.find((attribute) => attribute.name === 'src')?.value;
    if (src) links.push(src);
  }
  for (const child of node.childNodes ?? []) inspect(child, ids, links, duplicateIds);
}

/** @type {import('astro').AstroIntegration} */
export default {
  name: 'letzi-validate-links',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const files = new Set((await readdir(root, { recursive: true, withFileTypes: true }))
        .filter((entry) => entry.isFile())
        .map((entry) => '/' + relative(root, join(entry.parentPath, entry.name)).split(sep).join('/')));
      const pages = new Map();

      for (const file of files) {
        if (!file.endsWith('.html')) continue;
        const markup = await readFile(join(root, file), 'utf8');
        const ids = new Set();
        const links = [];
        const duplicateIds = new Set();
        inspect(parse(markup), ids, links, duplicateIds);
        pages.set(file, { ids, links, duplicateIds });
      }

      const failures = [];
      for (const [file, { links, duplicateIds }] of pages) {
        const page = file.replace(/\/index\.html$/, '/');
        for (const id of duplicateIds) failures.push(`${page} → duplicate ID "${id}"`);
        for (const href of links) {
          let target;
          let path;
          let id;
          try {
            target = new URL(href, new URL(page, origin));
            if (target.origin !== origin) continue;
            path = decodeURIComponent(target.pathname);
            id = decodeURIComponent(target.hash.slice(1));
          } catch {
            failures.push(`${page} → ${href}`);
            continue;
          }
          const filePath = files.has(path) ? path : path.replace(/\/?$/, '/index.html');
          if (!files.has(filePath) || (id && pages.has(filePath) && !pages.get(filePath).ids.has(id))) {
            failures.push(`${page} → ${href}`);
          }
        }
      }
      if (failures.length) throw new Error(`Invalid internal links:\n${[...new Set(failures)].join('\n')}`);
      logger.info(`Checked internal links, anchors and referenced assets in ${pages.size} HTML pages.`);
    },
  },
};
