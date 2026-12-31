// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import safeContent from './scripts/safe-content.mjs';
import pdfResources from './scripts/pdf-resources.mjs';
import validateLinks from './scripts/validate-links.mjs';
import validatePublic from './scripts/validate-public.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://liz-shaw.github.io/',
  integrations: [validatePublic, mdx(), pdfResources, validateLinks],
  trailingSlash: 'ignore',
  prerenderConflictBehavior: 'error',
  markdown: {
    processor: unified({
      remarkPlugins: [safeContent, remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
    },
  },
});
