import { extname } from 'node:path';
import type { ContentFormat } from '../content.config';

export const imageExtensions = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif'];
export const codeLanguages: Record<string, string> = {
  '.py': 'python', '.cpp': 'cpp', '.cc': 'cpp', '.cxx': 'cpp', '.hpp': 'cpp',
  '.h': 'c', '.c': 'c', '.rs': 'rust', '.js': 'javascript', '.ts': 'typescript',
  '.java': 'java', '.go': 'go', '.sh': 'bash', '.sql': 'sql', '.r': 'r',
};
const downloads = ['.zip', '.7z', '.tar', '.gz', '.txt', '.json', '.log', '.xlsx', '.docx', '.pptx', '.odt', '.ods', '.parquet', '.bin', '.dat'];

export function contentFormat(file: string): ContentFormat | undefined {
  const ext = extname(file).toLowerCase();
  if (ext === '.md' || ext === '.markdown') return 'markdown';
  if (ext === '.mdx') return 'mdx';
  if (ext === '.pdf') return 'pdf';
  if (ext === '.csv') return 'csv';
  if (ext === '.ipynb') return 'notebook';
  if (ext === '.xmind') return 'xmind';
  if (imageExtensions.includes(ext)) return 'image';
  if (Object.hasOwn(codeLanguages, ext)) return 'code';
  if (downloads.includes(ext)) return 'download';
}

export const contentTypeOf = (file: string) => {
  const ext = extname(file).toLowerCase();
  const types: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
    '.gif': 'image/gif', '.avif': 'image/avif',
  };
  return types[ext] ?? 'application/octet-stream';
};
