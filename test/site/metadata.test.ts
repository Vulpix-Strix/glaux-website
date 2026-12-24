import { expect, test } from 'vitest';

import { loadContent, resolveContentAssets } from '@/lib/editorial/content';
import { articleHead } from '@/lib/editorial/metadata';
import { landingHead, pageHead } from '@/lib/landing/metadata';
import { m } from '@/paraglide/messages';

import { ogContent } from '../support/og-content.ts';

const tags = (head: { meta: object[] }, key: 'property' | 'name') =>
  Object.fromEntries(
    head.meta
      .filter((item): item is Record<string, string> => key in item)
      .map((item) => [item[key], item.content]),
  );

test('page heads point to the card of the page, with its size, alt and a large twitter card', () => {
  for (const lang of ['en', 'es'] as const) {
    const head = landingHead(lang);
    expect(head.meta).toContainEqual({ title: m.landing_title({}, { locale: lang }) });
    const og = tags(head, 'property');
    expect(og['og:image']).toBe(`https://glauxconsole.dev/og/${lang}/index.png`);
    expect(og['og:image:width']).toBe('1200');
    expect(og['og:image:height']).toBe('630');
    expect(og['og:image:alt']).toBeTruthy();
    const twitter = tags(head, 'name');
    expect(twitter['twitter:card']).toBe('summary_large_image');
    expect(twitter['twitter:image']).toBe(og['og:image']);
    expect(
      head.links.some((link) => link.rel === 'canonical' && link.href.endsWith(`/${lang}`)),
    ).toBeTruthy();
    expect(head.links.filter((link) => link.rel === 'alternate').length).toBe(3);
  }
  const docs = pageHead('en', '/docs/guide', {
    title: 'Guide',
    description: 'd',
    languages: ['en'],
  });
  expect(docs.links.filter((link) => link.rel === 'alternate').length).toBe(2);
});

test('article heads use the generated card and keep canonical and alternates', () => {
  const sources = ogContent();
  const articles = loadContent(sources.editorial, false).map((entry) => entry.article);
  const withCover = articles.find((item) => item.slug === 'with-cover')!;
  const head = articleHead(withCover, articles);
  const og = tags(head, 'property');
  expect(og['og:image']).toBe('https://glauxconsole.dev/og/en/news/with-cover.png');
  expect(og['og:image:alt']).toBe('A screenshot');
  expect(og['og:type']).toBe('article');
  expect(tags(head, 'name')['twitter:card']).toBe('summary_large_image');
  expect(head.links.some((link) => link.rel === 'canonical')).toBeTruthy();
  expect(head.scripts[0].children).toMatch(/\/og\/en\/news\/with-cover\.png/);
});

test('cover and ogImage are independent: the cover never replaces the generated card', () => {
  const sources = ogContent();
  const assets = new Map();
  const articles = loadContent(sources.editorial, false).map(
    (entry) => resolveContentAssets(entry, sources.editorial, assets).article,
  );
  const head = (slug: string) => {
    const item = articles.find((candidate) => candidate.slug === slug)!;
    const result = articleHead(item, articles);
    return {
      item,
      og: tags(result, 'property'),
      twitter: tags(result, 'name'),
      json: JSON.parse(result.scripts[0].children),
    };
  };
  const card = (slug: string) => `https://glauxconsole.dev/og/en/news/${slug}.png`;

  const coverOnly = head('with-cover');
  expect(coverOnly.item.cover).toBeTruthy();
  expect(coverOnly.og['og:image']).toBe(card('with-cover'));
  expect(coverOnly.twitter['twitter:image']).toBe(card('with-cover'));
  expect(coverOnly.json.image).toBe(card('with-cover'));
  expect(coverOnly.og['og:image:width']).toBe('1200');

  const both = head('cover-and-og');
  expect(both.item.cover?.src).toMatch(/^\/editorial-assets\/.+shot\.png$/);
  expect(both.og['og:image']).toMatch(
    /^https:\/\/glauxconsole\.dev\/editorial-assets\/[a-f0-9]+-card\.png$/,
  );
  expect(both.twitter['twitter:image']).toBe(both.og['og:image']);
  expect(both.json.image).toBe(both.og['og:image']);
  expect(both.og['og:image:alt']).toBe('Card alt');
  expect(both.twitter['twitter:image:alt']).toBe('Card alt');

  const only = head('og-only');
  expect(only.item.cover).toBe(undefined);
  expect(only.og['og:image']).toBe(both.og['og:image']);
  expect(only.og['og:image:alt']).toBe('Only a card');
  expect(only.og['og:image:width']).toBe('1154');
  expect(only.og['og:image:height']).toBe('866');

  const unknown = head('og-unknown-size');
  expect(unknown.og['og:image']).toMatch(/card\.svg$/);
  expect(unknown.og['og:image:width']).toBe(undefined);
  expect(unknown.og['og:image:height']).toBe(undefined);

  for (const { og, twitter } of [coverOnly, both, only, unknown]) {
    expect(twitter['twitter:title']).toBe(og['og:title']);
    expect(twitter['twitter:description']).toBe(og['og:description']);
    expect(og['og:image']).toMatch(/^https:\/\//);
  }
});

test('pages other than the landing get their own canonical and x-default links', () => {
  const { links } = pageHead('es', '/credits', { title: 'T', description: 'D' });
  expect(links).toContainEqual({ rel: 'canonical', href: 'https://glauxconsole.dev/es/credits' });
  expect(links).toContainEqual({
    rel: 'alternate',
    hrefLang: 'x-default',
    href: 'https://glauxconsole.dev/en/credits',
  });
});
