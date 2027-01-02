import { readFile, stat } from 'node:fs/promises';
import { extname } from 'node:path';
import { parse } from 'csv-parse/sync';
import { codeToHtml } from 'shiki';
import { publicFile, publicRoot } from './public-path';
import { codeLanguages } from './content-formats';

const maxBytes = 2 * 1024 * 1024;
const maxCells = 60;
const asText = (value: unknown): string => typeof value === 'string' ? value
  : Array.isArray(value) ? value.filter((line) => typeof line === 'string').join('') : '';

export async function readPreview(file: string) {
  try {
    const path = await publicFile(await publicRoot(process.cwd()), file);
    if ((await stat(path)).size > maxBytes) return;
    return await readFile(path, 'utf8');
  } catch {
    return undefined;
  }
}

export async function highlightFile(file: string, text: string) {
  const language = codeLanguages[extname(file).toLowerCase()];
  return codeToHtml(text, { lang: language, themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false });
}

export function csvPreview(text: string) {
  const rows = parse(text, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
    max_record_size: 64 * 1024,
    to: 51,
  }) as string[][];
  const width = Math.min(20, Math.max(0, ...rows.map((row) => row.length)));
  return rows.map((row) => Array.from({ length: width }, (_, index) => row[index]?.slice(0, 2000) ?? ''));
}

type NotebookCell = { type: 'markdown' | 'raw' | 'code'; source: string; outputs: string[] };

export function notebookPreview(text: string): NotebookCell[] {
  const notebook = JSON.parse(text);
  if (!Array.isArray(notebook?.cells)) throw new Error('Expected notebook cells');
  return notebook.cells.slice(0, maxCells).flatMap((cell: {
    cell_type?: unknown;
    source?: unknown;
    outputs?: { text?: unknown; data?: Record<string, unknown> }[];
  } | null) => {
    if (!cell || typeof cell !== 'object') return [];
    const type = cell.cell_type;
    if (type !== 'code' && type !== 'markdown' && type !== 'raw') return [];
    const outputs = Array.isArray(cell.outputs) ? cell.outputs.slice(0, 8).map((output) =>
      asText(output?.text ?? output?.data?.['text/plain']).slice(0, 4000),
    ).filter(Boolean) : [];
    return [{ type, source: asText(cell.source).slice(0, 12000), outputs }];
  });
}
