import type { APIRoute } from 'astro';
import { loadContent } from '../../lib/content';
import { publicFile, publicRoot } from '../../lib/public-path';
import { readXmind, XmindProtectedFile } from '../../lib/xmind-preview';

export async function getStaticPaths() {
  const { files } = await loadContent();
  return files.filter(({ data }) => data.format === 'xmind').map(({ data }) => ({
    params: { file: data.file + '.json' },
    props: { file: data.file },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const file = props.file as string | undefined;
  if (!file) return new Response(null, { status: 404 });
  let map;
  try {
    map = await readXmind(await publicFile(await publicRoot(process.cwd()), file), true);
  } catch (error) {
    // The endpoint still exists for a malformed public map, so the page can offer the original file.
    map = error instanceof XmindProtectedFile ? { error: 'password-protected' } : null;
  }
  return Response.json(map, { headers: { 'X-Content-Type-Options': 'nosniff' } });
};
