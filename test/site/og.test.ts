import { expect, test } from 'vitest';

import { collectOgEntries } from '@/lib/og/entries';
import { ogHeight, ogImagePath, ogWidth, type OgEntry } from '@/lib/og/model';
import { pngSize } from '@/lib/og/png';
import { createOgRenderer } from '@/lib/og/render';
import { m } from '@/paraglide/messages';

import { ogContent, screenshot } from '../support/og-content.ts';

const find = (entries: OgEntry[], lang: string, page: string) =>
  entries.find((entry) => entry.lang === lang && entry.page === page);

test('card paths mirror the page paths below the language', () => {
  expect(ogImagePath('en', '')).toBe('/og/en/index.png');
  expect(ogImagePath('es', '/news')).toBe('/og/es/news.png');
  expect(ogImagePath('en', '/docs/api/btn')).toBe('/og/en/docs/api/btn.png');
});

test('cards take their labels from the messages of their language', () => {
  const entries = collectOgEntries(ogContent());
  for (const locale of ['en', 'es'] as const) {
    expect(find(entries, locale, '')?.title).toBe(m.landing_hero_title({}, { locale }));
    expect(find(entries, locale, '/news')?.title).toBe(m.editorial_news({}, { locale }));
  }
  const story = find(entries, 'es', '/news/sin-portada');
  expect(story?.kind).toBe('news');
  expect(story?.category?.label).toBe(m.editorial_topics_development({}, { locale: 'es' }));
  expect(story?.meta?.full).toContain(m.editorial_minutes({}, { locale: 'es' }));
  expect(story?.meta?.compact).toMatch(/1 min$/);
  expect(story?.cover).toBe(undefined);

  const devlog = find(entries, 'en', '/blog/devlog-twelve');
  expect(devlog?.devlog).toBe(12);
  expect(devlog?.path).toBe(
    `~/${m.editorial_topics_devlog({}, { locale: 'en' }).toLocaleLowerCase('en')}`,
  );
});

test('a cover is optional and only present when the article declares one', () => {
  const entries = collectOgEntries(ogContent());
  const cover = find(entries, 'en', '/news/with-cover')?.cover;
  expect(cover?.alt).toBe('A screenshot');
  expect(cover?.file.endsWith('shot.png')).toBeTruthy();
  expect(find(entries, 'en', '')?.cover).toBeTruthy();
});

test('documentation entries follow the manual of every version and only cover published languages', () => {
  const entries = collectOgEntries(ogContent()).filter((entry) => entry.kind === 'docs');
  // Every version has its own cards, and a page only one version has is only in that version.
  expect(entries.map((entry) => entry.page).sort()).toStrictEqual([
    '/docs/dev/api/graphics/spr',
    '/docs/dev/guide',
    '/docs/v0.1.0/guide',
  ]);
  const spr = find(entries, 'en', '/docs/dev/api/graphics/spr');
  expect(spr?.path).toBe('~/docs/dev/api/graphics');
  expect(spr?.subtitle).toBe('Draws a sprite.');
});

test('drafts have no card unless the dev server asks for them', () => {
  const sources = ogContent();
  const production = collectOgEntries(sources).map((entry) => entry.page);
  expect(!production.includes('/blog/secret')).toBeTruthy();
  const development = collectOgEntries({ ...sources, drafts: true }).map((entry) => entry.page);
  expect(development.includes('/blog/secret')).toBeTruthy();
});

const long = {
  en: 'Why I picked 8×8 tiles, 1024 tile references and a separate System ROM for a fantasy console that fits in 320×240 pixels',
  es: 'Hoja de ruta 2027: lo que viene para el shell, el editor de sprites y los cartuchos de la consola',
};
const variants = (lang: 'en' | 'es', title: string, withCover: boolean): OgEntry[] => {
  const cover = withCover ? { cover: { file: screenshot, alt: 'x' } } : {};
  const meta = { full: 'Oct 29, 2026  ·  4 min read', compact: 'Oct 29, 2026  ·  4 min' };
  const category = { label: 'Design', hue: 'pink' } as const;
  return [
    {
      lang,
      page: '',
      kind: 'landing',
      path: 'FANTASY CONSOLE',
      title,
      subtitle: 'A subtitle.',
      ...cover,
    },
    { lang, page: '/news/x', kind: 'news', path: '~/news', title, category, meta, ...cover },
    {
      lang,
      page: '/blog/x',
      kind: 'blog',
      path: '~/devlog',
      title,
      devlog: 7,
      category,
      meta,
      ...cover,
    },
    {
      lang,
      page: '/docs/guide/x',
      kind: 'docs',
      path: '~/docs/guide',
      title,
      subtitle: 'A subtitle.',
      ...cover,
    },
  ];
};

test('every template renders a 1200x630 PNG for short and long titles, with and without cover', async () => {
  const renderer = await createOgRenderer();
  for (const lang of ['en', 'es'] as const)
    for (const title of ['Meet Glaux', long[lang]])
      for (const withCover of [false, true])
        for (const entry of variants(lang, title, withCover)) {
          // oxlint-disable-next-line no-await-in-loop -- every card shares one native renderer
          const { png, fit } = await renderer.render(entry);
          expect(pngSize(png), `${entry.kind} ${lang}`).toStrictEqual({
            width: ogWidth,
            height: ogHeight,
          });
          expect(fit.truncated, `${entry.kind} ${lang} "${title.slice(0, 20)}"`).toBe(false);
        }
});

test('long titles shrink or drop the cover before they are ever cut', async () => {
  const renderer = await createOgRenderer();
  const [, news] = variants('en', 'Short', true);
  const short = await renderer.render(news);
  const longer = await renderer.render({ ...news, title: long.en });
  expect(longer.fit.titleSize < short.fit.titleSize).toBeTruthy();
  const extreme = await renderer.render({ ...news, title: `${long.en} ${long.en} ${long.en}` });
  expect(extreme.fit.withCover).toBe(false);
  expect(extreme.fit.truncated).toBe(true);
  expect(pngSize(extreme.png)).toStrictEqual({ width: ogWidth, height: ogHeight });
});
