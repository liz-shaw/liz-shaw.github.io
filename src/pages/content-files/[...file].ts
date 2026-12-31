import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { APIRoute } from 'astro';
import { loadContent, isDocument } from '../../lib/content';
import { contentRoot } from '../../lib/content-files';
import { contentTypeOf } from '../../lib/content-formats';

export async function getStaticPaths() {
  const site = await loadContent();
  return site.files.filter((entry) => !isDocument(entry)).map(({ data }) => ({
    params: { file: data.file },
    props: { file: data.file },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const file = props.file as string;
  return new Response(new Uint8Array(await readFile(join(process.cwd(), contentRoot, file))), {
    headers: { 'Content-Type': contentTypeOf(file), 'X-Content-Type-Options': 'nosniff' },
  });
};
