import { readFile } from 'node:fs/promises';
import type { APIRoute } from 'astro';
import { loadContent, isDocument } from '../../lib/content';
import { publicFile, publicRoot } from '../../lib/public-path';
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
  if (typeof file !== 'string') return new Response(null, { status: 404 });
  const path = await publicFile(await publicRoot(process.cwd()), file).catch(() => undefined);
  if (!path) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(await readFile(path)), {
    headers: { 'Content-Type': contentTypeOf(file), 'X-Content-Type-Options': 'nosniff' },
  });
};
