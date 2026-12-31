import { createReadStream, readdirSync } from 'node:fs';
import { cp, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = dirname(require.resolve('pdfjs-dist/package.json'));
const directories = ['cmaps', 'standard_fonts', 'wasm', 'iccs'];
const prefix = '/pdf-resources/';

/** @type {import('astro').AstroIntegration} */
export default {
  name: 'letzi-pdf-resources',
  hooks: {
    'astro:config:setup': ({ command, updateConfig }) => {
      if (command !== 'dev') return;
      const files = new Map(directories.flatMap((directory) =>
        readdirSync(join(root, directory), { withFileTypes: true }).filter((entry) => entry.isFile())
          .map(({ name }) => [prefix + directory + '/' + name, join(root, directory, name)]),
      ));
      updateConfig({ vite: { plugins: [{
        name: 'letzi-pdf-resources',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const path = (req.url ?? '').split('?')[0];
            const file = files.get(path);
            if (!file) return next();
            res.setHeader('Content-Type', path.endsWith('.wasm') ? 'application/wasm'
              : path.endsWith('.mjs') || path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
            const stream = createReadStream(file);
            stream.on('error', next);
            stream.pipe(res);
          });
        },
      }] } });
    },
    'astro:build:done': async ({ dir }) => {
      const assets = new URL('content-files/', dir);
      const paths = await readdir(assets, { recursive: true }).catch((error) => {
        if (error.code === 'ENOENT') return [];
        throw error;
      });
      if (!paths.some((path) => path.toLowerCase().endsWith('.pdf'))) return;
      await Promise.all(directories.map((directory) =>
        cp(join(root, directory), new URL(`pdf-resources/${directory}/`, dir), { recursive: true }),
      ));
    },
  },
};
