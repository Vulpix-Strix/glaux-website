import type { Locale } from '../../paraglide/runtime.js';

export const sections = ['news', 'blog'] as const;
export type EditorialSection = (typeof sections)[number];
export const categories = [
  'announcements',
  'development',
  'community',
  'showcases',
  'devlog',
  'technical',
  'design',
  'lessons',
] as const;
export type Category = (typeof categories)[number];
export const presentations = ['story', 'brief', 'showcase', 'event', 'video'] as const;
export type Presentation = (typeof presentations)[number];
export interface EditorialImage {
  src: string;
  alt: string;
  /** Filled from the file header when omitted, for PNG, JPEG and WebP. */
  width?: number;
  height?: number;
  caption?: string;
}
export interface OgImage {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
}
export interface Article {
  id: string;
  lang: Locale;
  section: EditorialSection;
  slug: string;
  title: string;
  description: string;
  date?: string;
  categories: Category[];
  status: 'draft' | 'published';
  author?: string;
  cover?: EditorialImage;
  ogImage?: OgImage;
  featured?: boolean;
  number?: number;
  series?: { id: string; title: string; part: number };
  presentation?: Presentation;
  event?: { start: string; end: string; timeZone: string; location: string };
  notice?: string;
  words: number;
  minutes: number;
  searchText: string;
}
export const articleUrl = (article: Pick<Article, 'lang' | 'section' | 'slug'>) =>
  `/${article.lang}/${article.section}/${article.slug}`;
export const isEditorialSection = (value: string): value is EditorialSection =>
  sections.some((section) => section === value);
