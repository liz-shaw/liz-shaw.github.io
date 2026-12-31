import type { APIRoute } from 'astro';
import { byRecent, loadContent } from '../lib/content';
import type { SearchEntry } from '../lib/search';

export const GET: APIRoute = async () => {
  const site = await loadContent();
  const entries: SearchEntry[] = site.published.toSorted(byRecent).map((entry) => {
    const crumbs = site.crumbs(entry);
    return {
      title: entry.data.title,
      href: site.href(entry),
      path: crumbs.slice(0, -1).map(({ label }) => label).join(' › '),
      description: entry.data.description ?? '',
      example: entry.data.example,
      text: site.searchText(entry),
      passages: site.searchBodies(entry).flatMap((body) => body.split(/\r?\n\s*\r?\n/u))
        .map((paragraph) => paragraph.trim().replace(/\s+/gu, ' '))
        .filter(Boolean),
    };
  });
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
