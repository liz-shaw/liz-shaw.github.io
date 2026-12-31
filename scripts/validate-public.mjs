import { lstat, readdir } from 'node:fs/promises';

const siteAssets = new Set(['favicon.svg', 'favicon.ico']);

/** @type {import('astro').AstroIntegration} */
export default {
  name: 'letzi-validate-public',
  hooks: {
    'astro:config:setup': async ({ command, config }) => {
      if (command !== 'build') return;
      const publicDir = await lstat(config.publicDir).catch((error) => {
        if (error.code === 'ENOENT') return undefined;
        throw error;
      });
      if (!publicDir) return;
      if (!publicDir.isDirectory()) throw new Error('public/ must be a local directory without symbolic links');
      const entries = await readdir(config.publicDir, { withFileTypes: true });
      const unexpected = entries.filter((entry) => !entry.isFile() || !siteAssets.has(entry.name));
      if (unexpected.length) {
        throw new Error(`Unexpected raw static assets in public/: ${unexpected.map(({ name }) => name).join(', ')}. Place reviewed content and attachments in src/content/public/.`);
      }
    },
  },
};
