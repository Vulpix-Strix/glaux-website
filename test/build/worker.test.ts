import path from 'node:path';

import { afterAll, beforeAll, expect, test } from 'vitest';

import { loadContent, resolveContentAssets } from '@/lib/editorial/content';
import { readCatalog } from '@/lib/glaux/versions';
import { pngSize } from '@/lib/og/png';

import { root } from '../support/files.ts';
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

test('the root redirects to the English landing and both landings are complete', async () => {
  expect(locationOf(await worker.request('/', 307))).toBe('/en');
  const home = await html('/en');
  expect(home).toMatch(/<html[^>]*lang="en"/);
  expect(home).toMatch(/Build small worlds/);
  const spanish = await html('/es');
  expect(spanish).toMatch(/<html[^>]*lang="es"/);
  expect(spanish).toMatch(/Crea pequeños mundos/);
  for (const [lang, page] of [
    ['en', home],
    ['es', spanish],
  ]) {
    expect(page).toMatch(new RegExp(`https://glauxconsole.dev/${lang}`));
    expect(page).toMatch(/href="\/en\/docs\/guide\/getting-started"/);
    expect(page).toMatch(/href="\/en\/docs\/guide\/game-loop"/);
    expect(page).toMatch(/href="\/en\/docs\/api"/);
    expect(page).toMatch(/signal-lost-gameplay.png/);
    expect(page).not.toMatch(/href="#"/);
    expect(page).not.toMatch(/\[FILE TYPE|\[POST|proof of concept/);
  }
});

test('the Credits page is served in both languages', async () => {
  for (const [lang, title] of [
    ['en', /Credits — Glaux/],
    ['es', /Créditos — Glaux/],
  ] as const) {
    const credits = await html(`/${lang}/credits`);
    expect(credits).toMatch(title);
    expect(credits).toMatch(new RegExp(`https://glauxconsole.dev/${lang}/credits`));
    expect(credits).toMatch(/Cuervolu/);
  }
});

test('editorial listings, filters and feeds work in both languages', async () => {
  for (const lang of ['en', 'es']) {
    for (const section of ['news', 'blog']) {
      const listing = await html(`/${lang}/${section}`);
      expect(listing).toMatch(new RegExp(`<html[^>]*lang="${lang}"`));
      expect(listing).toMatch(new RegExp(`https://glauxconsole.dev/${lang}/${section}`));
      expect(listing).not.toMatch(/Sample content|component-demo|Development preview/);
      expect(listing).toMatch(new RegExp(`href="/${lang}/blog"`));
      expect(await html(`/${lang}/${section}?q=term-with-no-editorial-matches`)).toMatch(
        lang === 'es'
          ? /No hay artículos que coincidan|Todavía no hay artículos/
          : /No articles match|No articles published/,
      );
      const feed = await worker.request(`/${lang}/${section}/rss.xml`);
      expect(feed.headers.get('content-type')).toMatch(/application\/rss\+xml/);
      expect(await feed.text()).toMatch(/<rss version="2.0">/);
    }
    await worker.request(`/${lang}/blog/component-demo`, 404);
    await worker.request(`/${lang}/news/missing`, 404);
  }
});

test('published articles and their assets are served, and those of drafts are not', async () => {
  const publicAssets = new Map();
  for (const entry of loadContent(editorial, false)) {
    resolveContentAssets(entry, editorial, publicAssets);
    const { article } = entry;
    const url = `/${article.lang}/${article.section}/${article.slug}`;
    const page = await html(url);
    expect(page).toMatch(/id="article-body"/);
    expect(page).toMatch(/property="og:type" content="article"/);
    expect(page, `${url}: canonical`).toContain(`https://glauxconsole.dev${url}`);
    expect(page).not.toMatch(
      /Switched to client rendering|Something went wrong|PRIVATE_CONTENT_SENTINEL/,
    );
  }
  // Everything a published article references, including a custom ogImage, is served.
  for (const url of publicAssets.keys()) await worker.request(url);
  // Assets used only by drafts are not, but one shared with a published article is public.
  const draftAssets = new Map();
  for (const entry of loadContent(editorial, true).filter(
    ({ article }) => article.status === 'draft',
  ))
    resolveContentAssets(entry, editorial, draftAssets);
  for (const url of draftAssets.keys()) if (!publicAssets.has(url)) await worker.request(url, 404);
  for (const pathname of [
    '/content/editorial/assets/component-demo/demo.mp4',
    '/editorial-assets/component-demo/demo.mp4',
    '/fr/blog',
  ])
    await worker.request(pathname, 404);
});

test('static files are served', async () => {
  for (const pathname of [
    '/fonts/pixel-code-regular.woff2',
    '/images/landing/signal-lost-sprites.png',
    '/images/landing/icons/code.png',
    '/ASSET-CREDITS.txt',
    '/credits/editorial.json',
  ])
    expect((await worker.request(pathname)).ok).toBe(true);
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
    expect((await worker.request(pathname, 404)).status).toBe(404);
});
