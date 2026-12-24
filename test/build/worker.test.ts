import { readFileSync } from 'node:fs';
import path from 'node:path';

import { afterAll, beforeAll, expect, test } from 'vitest';

import type { EditorialFile } from '@/lib/credits/data';
import { loadContent, resolveContentAssets } from '@/lib/editorial/content';
import { readCatalog } from '@/lib/glaux/versions';
import { documentationLinks } from '@/lib/landing/navigation';
import { pngSize } from '@/lib/og/png';
import { m } from '@/paraglide/messages';

import { root } from '../support/files.ts';
import { headingById } from '../support/html.ts';
import { startWorker, type LocalWorker } from './serve.ts';

// Serves the output of `pnpm build` and checks the real content of the site, without deploying.
const editorial = path.join(root, 'content/editorial');
const catalog = readCatalog(path.join(root, 'content/glaux'));
const version = catalog.default;
const docsBase = `/en/docs/${version}`;

let worker: LocalWorker;
beforeAll(async () => {
  worker = await startWorker(root);
}, 60_000);
afterAll(() => worker?.stop());

const html = async (pathname: string) => (await worker.request(pathname)).text();
const locationOf = (response: Response) =>
  new URL(response.headers.get('location')!, worker.origin).pathname;

test('the root redirects to the English landing', async () => {
  expect(locationOf(await worker.request('/', 307))).toBe('/en');
});

test.for(['en', 'es'] as const)('the %s landing is served in its language', async (locale) => {
  const page = await html(`/${locale}`);
  expect(page).toMatch(new RegExp(`<html[^>]*lang="${locale}"`));
  expect(headingById(page, 'hero-title')).toBe(m.landing_hero_title({}, { locale }));
  expect(page).toContain(`rel="canonical" href="https://glauxconsole.dev/${locale}"`);
  for (const { slug } of documentationLinks) expect(page).toContain(`href="/en/docs/${slug}"`);
  expect(page).not.toContain('href="#"');

  const images = [...page.matchAll(/<img[^>]*src="(\/[^"]+)"/g)].map((match) => match[1]);
  expect(images.length).toBeGreaterThan(0);
  for (const image of new Set(images)) expect(await worker.status(image), image).toBe(200);
});

test.for(['en', 'es'] as const)('the %s Credits page lists the people of Glaux', async (locale) => {
  const page = await html(`/${locale}/credits`);
  expect(headingById(page, 'credits-title')).toBe(m.credits_hero_title({}, { locale }));
  expect(page).toContain(`rel="canonical" href="https://glauxconsole.dev/${locale}/credits"`);
  const { sections }: EditorialFile = JSON.parse(
    readFileSync(path.join(root, 'public/credits/editorial.json'), 'utf8'),
  );
  const people = sections.flatMap((section) =>
    section.items.map((item) => (item.type === 'message' ? item.text : item.name)),
  );
  expect(people.length).toBeGreaterThan(0);
  for (const person of people) expect(page).toContain(person);
});

test('editorial listings and feeds are served in both languages', async () => {
  for (const lang of ['en', 'es']) {
    for (const section of ['news', 'blog']) {
      const listing = await html(`/${lang}/${section}`);
      expect(listing).toMatch(new RegExp(`<html[^>]*lang="${lang}"`));
      expect(listing).toContain(`https://glauxconsole.dev/${lang}/${section}`);
      expect(listing).not.toContain('component-demo');
      const feed = await worker.request(`/${lang}/${section}/rss.xml`);
      expect(feed.headers.get('content-type')).toMatch(/application\/rss\+xml/);
      expect(await feed.text()).toMatch(/<rss version="2.0">/);
    }
    expect(await worker.status(`/${lang}/news/missing`)).toBe(404);
  }
});

// No article may be published yet. `versioned-build.test.ts` checks a published fixture.
test('articles and their assets are served only when published', async () => {
  const entries = loadContent(editorial, true);
  const published = new Map();
  const drafts = new Map();
  for (const entry of entries) {
    const { lang, section, slug, status } = entry.article;
    const url = `/${lang}/${section}/${slug}`;
    const isPublished = status === 'published';
    resolveContentAssets(entry, editorial, isPublished ? published : drafts);
    expect(await worker.status(url), url).toBe(isPublished ? 200 : 404);
  }
  expect(entries.length).toBeGreaterThan(0);
  // An asset a draft shares with a published article is public.
  for (const url of new Set([...published.keys(), ...drafts.keys()]))
    expect(await worker.status(url), url).toBe(published.has(url) ? 200 : 404);
  for (const pathname of [
    '/content/editorial/assets/component-demo/demo.mp4',
    '/editorial-assets/component-demo/demo.mp4',
    '/fr/blog',
  ])
    expect(await worker.status(pathname), pathname).toBe(404);
});

test('fonts, credits and attributions are served', async () => {
  for (const pathname of [
    '/fonts/pixel-code-regular.woff2',
    '/ASSET-CREDITS.txt',
    '/credits/editorial.json',
  ])
    expect(await worker.status(pathname), pathname).toBe(200);
});

test('URLs without a version, stable and version roots redirect once to a page that exists', async () => {
  const stable = catalog.versions.find((v) => v.kind === 'release')?.id ?? version;
  for (const [from, to] of [
    ['/en/docs/guide', `${docsBase}/guide`],
    ['/en/docs/guide/getting-started', `${docsBase}/guide/getting-started`],
    ['/en/docs/stable/guide', `/en/docs/${stable}/guide`],
    ['/en/docs', `${docsBase}/guide`],
    [docsBase, `${docsBase}/guide`],
    ['/en/docs/guide.md', `${docsBase}/guide.md`],
  ]) {
    const location = locationOf(await worker.request(from, 307));
    expect(location, from).toBe(to);
    await worker.request(location);
  }
});

test('a manual page names its version, stays in it and links to bundled assets', async () => {
  const response = await worker.request(`${docsBase}/guide`);
  expect(response.headers.get('vary')).toMatch(/Accept/i);
  const head = await worker.request(`${docsBase}/guide`, 200, { method: 'HEAD' });
  expect(await head.text()).toBe('');
  const docs = await response.text();
  expect(docs, 'canonical names the version').toContain(
    `https://glauxconsole.dev${docsBase}/guide`,
  );
  expect(docs).toMatch(/<title>.*Glaux<\/title>/);
  expect(docs).toMatch(/id="gx-version-select"/);
  for (const [, link] of docs.matchAll(/href="\/en\/docs\/([^"/#]*)/g))
    expect(link, 'every manual link stays in the version').toBe(version);
  const asset = /(?:src|href)="(\/assets\/[^"?]+\.(?:js|css))"/.exec(docs);
  expect(asset, 'HTML links to bundled assets').not.toBeNull();
  await worker.request(asset![1]);
});

test('Markdown is served by URL and by content negotiation', async () => {
  const markdown = await worker.request(`${docsBase}/guide.md`);
  expect(markdown.headers.get('content-type')).toMatch(/text\/markdown/);
  expect(await markdown.text()).toMatch(/^# /);
  const negotiated = await worker.request(`${docsBase}/guide`, 307, {
    headers: { Accept: 'text/markdown' },
  });
  expect(locationOf(negotiated)).toBe(`${docsBase}/guide.md`);
  expect(negotiated.headers.get('vary')).toMatch(/Accept/i);
});

test('search returns documentation of the version', async () => {
  for (const query of ['', `&tag=${version}`]) {
    const response = await worker.request(`/api/search?query=game&locale=en${query}`);
    const search: { url: string }[] = await response.json();
    expect(Array.isArray(search)).toBe(true);
    expect(search.length, 'search returns real documentation results').toBeGreaterThan(0);
    expect(
      search.every((hit) => hit.url.startsWith(`${docsBase}/`)),
      'search stays in the version',
    ).toBe(true);
  }
  await worker.request('/api/search?query=game&locale=en&tag=v9.9.9', 400);
});

test('the LLM files and the sitemap describe the documentation', async () => {
  for (const pathname of ['/llms.txt', '/llms-full.txt'])
    expect(await html(pathname)).toMatch(/Glaux|Guide|guide/);
  const sitemap = await html('/sitemap.xml');
  expect(sitemap).toContain(`<loc>https://glauxconsole.dev${docsBase}/guide</loc>`);
  expect(sitemap, 'the sitemap has no redirecting URLs').not.toMatch(/\/docs\/(stable\/|guide)/);
});

test('Open Graph images are served as WebP and PNG', async () => {
  const og = await worker.request(`/en/og/${version}/guide/image.webp`);
  expect(og.headers.get('content-type')).toMatch(/image\/webp/);
  const bytes = new Uint8Array(await og.arrayBuffer());
  expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('RIFF');
  expect(bytes.length).toBeGreaterThan(1000);
  for (const pathname of [
    '/og/en/index.png',
    '/og/es/news.png',
    `/og/en/docs/${version}/guide.png`,
  ]) {
    const card = await worker.request(pathname);
    expect(card.headers.get('content-type')).toMatch(/image\/png/);
    const png = new Uint8Array(await card.arrayBuffer());
    expect(pngSize(png), pathname).toStrictEqual({ width: 1200, height: 630 });
  }
});

test('unknown pages, versions and languages are not found', async () => {
  for (const pathname of [
    '/en/docs/missing',
    '/en/docs/v9.9.9/guide',
    `${docsBase}/missing`,
    '/og/en/missing.png',
    '/en/docs/missing.md',
    '/en/og/missing/image.webp',
    '/es/docs/guide',
    '/es/docs/guide.md',
    '/es/og/guide/image.webp',
    '/unknown',
  ])
    expect(await worker.status(pathname), pathname).toBe(404);
});
