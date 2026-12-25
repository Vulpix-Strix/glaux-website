import {
  categories,
  presentations,
  type Article,
  type EditorialImage,
  type OgImage,
} from './model.ts';

/** The part of an article that its frontmatter declares. */
export type Frontmatter = Omit<
  Article,
  'lang' | 'section' | 'slug' | 'words' | 'minutes' | 'searchText'
>;

type Fields = Record<string, unknown>;

function text(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Missing or invalid ${name}`);
  return value;
}
function positive(value: unknown, name: string) {
  if (!Number.isSafeInteger(value) || Number(value) < 1) throw new Error(`Invalid ${name}`);
  return Number(value);
}
const optional = <T>(value: unknown, name: string, read: (value: unknown, name: string) => T) =>
  value === undefined ? undefined : read(value, name);

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // A month or day out of range gives an invalid date, and February 30 rolls over to March.
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function parsePublication(data: Fields, file: string) {
  const status = (['draft', 'published'] as const).find((value) => value === data.status);
  if (!status) throw new Error(`${file}: status must be draft or published`);
  const date = optional(data.date, 'date', text);
  if ((status === 'published' && !date) || (date && !isCalendarDate(date)))
    throw new Error(`${file}: date must be YYYY-MM-DD`);
  return { status, date };
}

function parseCategories(value: unknown, file: string): Article['categories'] {
  if (
    !Array.isArray(value) ||
    !value.length ||
    value.some((category) => !categories.includes(category))
  )
    throw new Error(`${file}: invalid categories`);
  return [...new Set(value)] as Article['categories'];
}

function parseCover(value: unknown): EditorialImage | undefined {
  if (!value) return undefined;
  const image = value as Fields;
  return {
    src: text(image.src, 'cover.src'),
    alt: text(image.alt, 'cover.alt'),
    width: optional(image.width, 'cover.width', positive),
    height: optional(image.height, 'cover.height', positive),
    caption: optional(image.caption, 'cover.caption', text),
  };
}

function parseOgImage(value: unknown): OgImage | undefined {
  if (!value) return undefined;
  const image = value as Fields;
  return { src: text(image.src, 'ogImage.src'), alt: optional(image.alt, 'ogImage.alt', text) };
}

function parseSeries(value: unknown): Article['series'] {
  if (!value) return undefined;
  const series = value as Fields;
  return {
    id: text(series.id, 'series.id'),
    title: text(series.title, 'series.title'),
    part: positive(series.part, 'series.part'),
  };
}

function parsePresentation(value: unknown, file: string) {
  const presentation = presentations.find((candidate) => candidate === (value ?? 'story'));
  if (!presentation) throw new Error(`${file}: invalid presentation`);
  return presentation;
}

const hasOffset = (value: string) => /(Z|[+-]\d\d:\d\d)$/.test(value);

function parseEvent(value: unknown, file: string): Article['event'] {
  if (!value) return undefined;
  const fields = value as Fields;
  const event = {
    start: text(fields.start, 'event.start'),
    end: text(fields.end, 'event.end'),
    timeZone: text(fields.timeZone, 'event.timeZone'),
    location: text(fields.location, 'event.location'),
  };
  if (
    !Number.isFinite(Date.parse(event.start)) ||
    Date.parse(event.end) <= Date.parse(event.start) ||
    !hasOffset(event.start) ||
    !hasOffset(event.end)
  )
    throw new Error(`${file}: invalid event dates or offsets`);
  // Throws when the time zone does not exist.
  Intl.DateTimeFormat('en', { timeZone: event.timeZone });
  return event;
}

export function parseFrontmatter(data: Fields, file: string): Frontmatter {
  const { status, date } = parsePublication(data, file);
  const presentation = parsePresentation(data.presentation, file);
  const event = parseEvent(data.event, file);
  if (presentation === 'event' && !event)
    throw new Error(`${file}: event presentation needs event metadata`);
  return {
    id: text(data.id, 'id'),
    title: text(data.title, 'title'),
    // Drafts may start with an empty description, as `pnpm new:post` writes them.
    description:
      status === 'draft' && data.description === '' ? '' : text(data.description, 'description'),
    status,
    date,
    categories: parseCategories(data.categories, file),
    cover: parseCover(data.cover),
    ogImage: parseOgImage(data.ogImage),
    series: parseSeries(data.series),
    presentation,
    event,
    author: optional(data.author, 'author', text),
    notice: optional(data.notice, 'notice', text),
    featured: data.featured === true,
    number: optional(data.number, 'number', positive),
  };
}
