export const navigation = {
  home: 'Home',
  library: 'Library',
  notes: 'Notes',
  projects: 'Projects',
  papers: 'Papers',
  experiments: 'Experiments',
  cv: 'CV',
  blog: 'Blog',
  resources: 'Resources',
  personal: 'Personal',
} as const;

export type Section = keyof typeof navigation;
export const catalogs = ['library', 'notes', 'projects', 'papers', 'experiments', 'blog', 'resources', 'personal'] as const;
export type Catalog = typeof catalogs[number];
export const contentSections = [...catalogs, 'cv'] as const;
export type ContentSection = typeof contentSections[number];

export const publicLinks: { label: string; href: string }[] = [];

export function sectionHref(section: Section) {
  return section === 'home' ? '/' : `/${section}/`;
}
