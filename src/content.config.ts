import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { contentFiles } from './lib/content-loader';
import { contentSections } from './config/site';
import { personalCategories, taxonomy } from './config/taxonomy';

const text = z.string().trim().min(1);
const url = z.url({ protocol: /^https?$/ });
const id = z.string().regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u);
const subject = z.enum(Object.keys(taxonomy) as (keyof typeof taxonomy)[]);
const category = z.enum(Object.keys(personalCategories) as (keyof typeof personalCategories)[]);
export const kinds = ['article', 'book', 'course-notes', 'study-guide', 'chapter'] as const;
const formats = ['markdown', 'mdx', 'pdf', 'image', 'code', 'csv', 'notebook', 'xmind', 'download'] as const;

const fields = {
  title: text.optional(),
  description: text.optional(),
  subject: subject.optional(),
  topic: text.optional(),
  tags: z.array(text).default([]),
  created: z.iso.date().optional(),
  updated: z.iso.date().optional(),
  type: z.enum(kinds).optional(),
  order: z.number().int().nonnegative().optional(),
  chapterBase: z.literal('topic').optional(),
  chapterOrder: z.array(text.refine(
    (path) => !/[\\:\u0000-\u001f\u007f]/u.test(path) && path.split('/').every((part) => part && part !== '.' && part !== '..'),
    'Use a relative chapter or folder path',
  ))
    .refine((paths) => new Set(paths).size === paths.length, 'Chapter paths must be unique')
    .optional(),
  draft: z.boolean().default(false),
  language: z.enum(['en', 'zh']).optional(),
  related: z.array(text).default([]),
  cover: text.optional(),
  caption: text.optional(),
  slug: id.optional(),
  example: z.boolean().default(false),
  category: category.optional(),
  status: z.enum(['active', 'completed', 'archived']).optional(),
  repository: url.optional(),
  technologies: z.array(text).default([]),
  citation: text.optional(),
  source: url.optional(),
  access: text.optional(),
  environment: text.optional(),
  artifacts: z.array(url).default([]),
};

export const authorMetadata = z.strictObject(fields).refine(
  ({ created, updated }) => !created || !updated || updated >= created,
  { path: ['updated'], message: 'Updated date precedes creation date' },
);

const resolved = z.strictObject({
  ...fields,
  title: text,
  slug: id,
  type: z.enum(kinds),
  language: z.enum(['en', 'zh']),
  section: z.enum(contentSections),
  topicLabel: text.optional(),
  topicId: id.optional(),
  format: z.enum(formats),
  file: text,
  book: text.optional(),
  groups: z.array(text),
  chapterKey: z.array(text),
  attachmentOf: text.optional(),
  sharedAttachment: z.boolean().optional(),
  aliases: z.array(text).optional(),
  pdfStatus: z.enum(['text', 'no-text', 'unavailable']).optional(),
});

export type AuthorMetadata = z.infer<typeof authorMetadata>;
export type ContentData = z.infer<typeof resolved>;
export type ContentFormat = ContentData['format'];

export const collections = {
  knowledge: defineCollection({
    loader: contentFiles(authorMetadata, new Set(Object.keys(fields))),
    schema: resolved,
  }),
};
