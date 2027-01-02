import { stat } from 'node:fs/promises';
import { imageSize } from 'image-size';
import { openPromise, type Entry } from 'yauzl';
import { mindMapTopics, normalizeXmind, type MindMap, type MindMapImage } from './xmind-model.ts';
import { fromLegacyXmind } from './xmind-xml.ts';

const mib = 1024 * 1024;
const archiveLimit = 64 * mib;
const declaredLimit = 64 * mib;
const documentLimit = 2 * mib;
const resourceLimit = 4 * mib;
const imageBudget = 12 * mib;
const maxEntries = 4096;
const rasterTypes: Readonly<Record<string, string>> = {
  png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
};

async function readArchive(path: string) {
  if ((await stat(path)).size > archiveLimit) throw new Error('XMind archive exceeds 64 MiB');
  const zip = await openPromise(path, {
    lazyEntries: true, autoClose: false, strictFileNames: true, validateEntrySizes: true,
  });
  if (zip.fileSize <= archiveLimit) return zip;
  zip.close();
  throw new Error('XMind archive exceeds 64 MiB');
}

export class XmindProtectedFile extends Error {}

export async function readXmind(path: string, includeImages = false): Promise<MindMap> {
  const zip = await readArchive(path);
  try {
    if (zip.entryCount > maxEntries) throw new Error('XMind contains too many ZIP entries');
    const entries = new Map<string, Entry>();
    let declared = 0;
    for await (const entry of zip.eachEntry()) {
      const name = entry.fileName;
      const unixType = (entry.externalFileAttributes >>> 16) & 0o170000;
      if (/[:\u0000-\u001f\u007f]/u.test(name) || name.split('/').includes('.') ||
          entries.has(name) || (unixType && unixType !== 0o100000 && unixType !== 0o040000)) {
        throw new Error('Unsupported XMind archive entry');
      }
      declared += entry.uncompressedSize;
      if (declared > declaredLimit) throw new Error('XMind declared ZIP content exceeds 64 MiB');
      entries.set(name, entry);
    }

    async function read(name: string, limit: number) {
      const entry = entries.get(name);
      if (!entry) return undefined;
      if (entry.uncompressedSize > limit) throw new Error('XMind ZIP entry exceeds its size limit');
      const stream = await zip.openReadStreamPromise(entry);
      const chunks: Buffer[] = [];
      let bytes = 0;
      for await (const chunk of stream) {
        bytes += chunk.length;
        if (bytes > limit) throw new Error('XMind inflated data exceeds its size limit');
        chunks.push(chunk);
      }
      return Buffer.concat(chunks, bytes);
    }

    const modern = await read('content.json', documentLimit);
    const legacy = modern ? undefined : await read('content.xml', documentLimit);
    if (!modern && !legacy) throw new Error('XMind manifest is missing');
    let input: unknown;
    if (modern) {
      const utf8 = new TextDecoder('utf-8', { fatal: true });
      try {
        input = JSON.parse(utf8.decode(modern));
      } catch (error) {
        const manifest = await read('manifest.json', documentLimit);
        const metadata = manifest ? JSON.parse(utf8.decode(manifest)) as unknown : undefined;
        if (metadata && typeof metadata === 'object' && Object.hasOwn(metadata, 'password-hint')) {
          throw new XmindProtectedFile('This XMind workbook is password-protected');
        }
        throw error;
      }
    } else {
      input = fromLegacyXmind(legacy!, await read('styles.xml', documentLimit));
    }
    const sheets = normalizeXmind(input);
    const images: Record<string, MindMapImage> = Object.create(null);
    function dataImage(bytes: Buffer): MindMapImage {
      const { type, width, height } = imageSize(bytes);
      const mime = type && rasterTypes[type];
      if (!mime || width < 1 || height < 1 || width * height > 12_000_000) throw new Error('Image dimensions or format');
      return { width, height, src: 'data:' + mime + ';base64,' + bytes.toString('base64') };
    }
    let thumbnail;
    let omittedImages = 0;
    if (includeImages) {
      const resources = new Set(sheets.flatMap(({ root }) =>
        [...mindMapTopics(root)].flatMap(({ image }) => image ? [image] : []),
      ));
      let remaining = imageBudget;
      let accepted = 0;
      for (const name of resources) {
        try {
          if (accepted >= 128 || !/\.(?:png|jpe?g|gif|webp)$/iu.test(name)) throw new Error('Image type or count');
          const bytes = await read(name, Math.min(resourceLimit, remaining));
          if (!bytes) throw new Error('Image is missing');
          remaining -= bytes.length;
          images[name] = dataImage(bytes);
          accepted++;
        } catch {
          omittedImages++;
        }
      }
      try {
        const bytes = await read('Thumbnails/thumbnail.png', Math.min(512 * 1024, remaining));
        if (bytes) thumbnail = dataImage(bytes).src;
      } catch {}
    }
    return { sheets, images, thumbnail, omittedImages };
  } finally {
    zip.close();
  }
}

export async function xmindIndexText(path: string) {
  const { sheets } = await readXmind(path);
  return sheets.flatMap(({ title, root }) => [
    title, ...[...mindMapTopics(root)].map(({ title, notes }) => [title, notes].filter(Boolean).join(': ')).filter(Boolean),
  ]).join('\n\n');
}
