import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const pdfRoot = pathToFileURL(dirname(require.resolve('pdfjs-dist/package.json')) + sep);

export async function extractPdf(path: string) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({
    data: new Uint8Array(await readFile(path)),
    cMapUrl: new URL('cmaps/', pdfRoot).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('standard_fonts/', pdfRoot).href,
    useSystemFonts: false,
    disableFontFace: true,
    enableXfa: false,
    verbosity: 0,
  });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let index = 1; index <= doc.numPages; index++) {
      const page = await doc.getPage(index);
      const { items } = await page.getTextContent();
      pages.push(items.map((item) => 'str' in item ? item.str + (item.hasEOL ? '\n' : '') : '').join(' '));
      page.cleanup();
    }
    return pages.join('\n').trim();
  } finally {
    await task.destroy();
  }
}
