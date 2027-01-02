import { lstat, realpath } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

export const contentRoot = 'src/content/public';

export function ignoredName(name: string) {
  const lower = name.toLowerCase();
  return name.startsWith('.') || (name.startsWith('_') && lower !== '_assets')
    || name.startsWith('~$') || /^#.*#$/u.test(name) || /(?:~|\.(?:tmp|swp|swo|bak))$/iu.test(name)
    || ['cache', 'caches', 'plugins', 'node_modules', 'obsidian.json', 'workspace.json',
      'workspace-mobile.json', 'desktop.ini', 'thumbs.db'].includes(lower);
}

export async function publicRoot(project: string) {
  let root = await realpath(project);
  for (const part of contentRoot.split('/')) {
    root = join(root, part);
    if (!(await lstat(root)).isDirectory()) throw new Error('Public content root must be a local directory.');
  }
  return root;
}

export async function publicFile(root: string, file: string) {
  const parts = file.split('/');
  if (isAbsolute(file) || /[\\:\u0000-\u001f\u007f]/u.test(file) ||
      parts.some((part) => !part || part === '..' || ignoredName(part))) {
    throw new Error('Invalid public content path.');
  }
  let path = resolve(root);
  for (const [index, part] of parts.entries()) {
    path = join(path, part);
    const info = await lstat(path);
    if (index === parts.length - 1 ? !info.isFile() : !info.isDirectory()) {
      throw new Error('Public content cannot contain symbolic links or special files.');
    }
  }
  const resolved = await realpath(path);
  const suffix = relative(await realpath(root), resolved);
  if (!suffix || suffix === '..' || suffix.startsWith('..' + sep) || isAbsolute(suffix)) {
    throw new Error('Public content path is outside the public root.');
  }
  return resolved;
}
