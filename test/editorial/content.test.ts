import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { calendarFile } from '@/lib/editorial/calendar';
import {
  articleNeighbors,
  articleTranslations,
  articlesFor,
  parseArticleSearch,
  queryArticles,
  relatedArticles,
  rssFeed,
  seriesArticles,
} from '@/lib/editorial/catalog';
import { loadContent, parseContent, resolveContentAssets } from '@/lib/editorial/content';
import { articleHead } from '@/lib/editorial/metadata';
import type { Article } from '@/lib/editorial/model';

import { tempDir, writeTree } from '../support/files.ts';
const frontmatter = (extra = '') =>
  `---\nid: example\ntitle: Test article\ndescription: Test fixture only\nstatus: published\ndate: 2026-10-01\ncategories: [devlog]\n${extra}---\n\n## A heading\n\nA paragraph for testing.\n`;
function article(overrides: Partial<Article> = {}): Article {
  return {
    id: 'example',
    lang: 'en',
    section: 'blog',
    slug: 'example',
    title: 'Test fixture',
    description: 'Only tests',
    status: 'published',
    date: '2026-10-01',
    categories: ['devlog'],
    searchText: 'specific words',
    minutes: 1,
    words: 2,
    ...overrides,
  };
}
test('content validates metadata, publication dates, duplicate identities and series parts', () => {
  const dir = writeTree(tempDir(), { 'en/blog/example.mdx': frontmatter() });
  const file = path.join(dir, 'en/blog/example.mdx');
  expect(parseContent(file, dir).article.minutes).toBe(1);
  for (const source of [
    frontmatter().replace('2026-10-01', '2026-02-30'),
    frontmatter().replace('status: published', 'status: unknown'),
    frontmatter().replace('[devlog]', '[missing]'),
    frontmatter() + '\nimport X from "./private.mdx";\n',
  ]) {
    writeFileSync(file, source);
    expect(() => parseContent(file, dir)).toThrow();
  }
  writeFileSync(file, frontmatter('series: {id: test, title: Test, part: 1}\n'));
  writeFileSync(path.join(dir, 'en/blog/another.mdx'), frontmatter());
  expect(() => loadContent(dir, false)).toThrow(/Duplicate article identity/);
  writeFileSync(
    path.join(dir, 'en/blog/another.mdx'),
    frontmatter('series: {id: test, title: Test, part: 1}\n').replace('id: example', 'id: other'),
  );
  expect(() => loadContent(dir, false)).toThrow(/Duplicate series part/);
});
test('drafts are excluded before compilation and their exclusive assets are never registered', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/public.mdx': frontmatter(),
    'en/blog/private.mdx':
      frontmatter()
        .replace('id: example', 'id: private')
        .replace('status: published', 'status: draft') +
      '\n![Private](asset:private/private.png)\n',
    'assets/private/private.png': 'PRIVATE_ASSET_SENTINEL',
  });
  const published = loadContent(dir, false);
  const development = loadContent(dir, true);
  expect(published.length).toBe(1);
  expect(development.length).toBe(2);
  const assets = new Map();
  for (const entry of published) resolveContentAssets(entry, dir, assets);
  expect(assets.size).toBe(0);
  const draft = development.find((entry) => entry.article.status === 'draft')!;
  const resolved = resolveContentAssets(draft, dir, assets);
  expect(resolved.body).toMatch(/\/editorial-assets\/[a-f0-9]+-private.png/);
  expect(assets.size).toBe(1);
});
test('asset references are valid only inside an article folder and must exist', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/public.mdx': frontmatter(),
    'assets/example/a.png': 'A',
  });
  const [entry] = loadContent(dir, false);
  const resolve = (body: string) => resolveContentAssets({ ...entry, body }, dir, new Map());
  expect(resolve('asset:example/a.png').body).toMatch(/^\/editorial-assets\/[a-f0-9]+-a\.png$/);
  expect(() => resolve('asset:example/../../secret.png')).toThrow(/invalid asset/);
  expect(() => resolve('asset:a.png')).toThrow(/invalid asset/);
  expect(() => resolve('asset:example/missing.png')).toThrow(/asset not found/);
});
test('publishing only needs status and date: references resolve to the same URLs', () => {
  const draft = frontmatter()
    .replace('status: published\ndate: 2026-10-01\n', 'status: draft\n')
    .concat('\n![Shell](asset:example/shell.png)\n');
  const dir = writeTree(tempDir(), {
    'en/blog/example.mdx': draft,
    'assets/example/shell.png': 'SHELL',
  });
  const urls = () => {
    const [entry] = loadContent(dir, true);
    return resolveContentAssets(entry, dir, new Map()).body.match(
      /\/editorial-assets\/\S+\.png/,
    )?.[0];
  };
  const before = urls();
  expect(before).toBeTruthy();
  writeFileSync(
    path.join(dir, 'en/blog/example.mdx'),
    draft.replace('status: draft\n', 'status: published\ndate: 2026-10-01\n'),
  );
  expect(loadContent(dir, false).length).toBe(1);
  expect(urls()).toBe(before);
});
test('an asset shared with a published article is public even when a draft also uses it', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/public.mdx': frontmatter() + '\n![Shared](asset:example/shared.png)\n',
    'en/blog/private.mdx':
      frontmatter()
        .replace('id: example', 'id: private')
        .replace('status: published', 'status: draft') +
      '\n![Shared](asset:example/shared.png)\n![Own](asset:example/own.png)\n',
    'assets/example/shared.png': 'SHARED',
    'assets/example/own.png': 'OWN',
  });
  const assets = new Map();
  for (const entry of loadContent(dir, false)) resolveContentAssets(entry, dir, assets);
  expect([...assets.keys()].map((url) => url.split('-').pop())).toStrictEqual(['shared.png']);
});
test('drafts may leave the description empty, published articles may not', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/draft.mdx': frontmatter()
      .replace('status: published\ndate: 2026-10-01\n', 'status: draft\n')
      .replace('description: Test fixture only', 'description: ""'),
  });
  const file = path.join(dir, 'en/blog/draft.mdx');
  expect(parseContent(file, dir).article.description).toBe('');
  writeFileSync(file, frontmatter().replace('description: Test fixture only', 'description: ""'));
  expect(() => parseContent(file, dir)).toThrow(/description/);
});
test('catalog filters, clamps pagination and excludes drafts and other locales', () => {
  const articles = Array.from({ length: 14 }, (_, i) =>
    article({
      id: `id-${i}`,
      slug: `post-${i}`,
      date: `2026-10-${String(i + 1).padStart(2, '0')}`,
    }),
  );
  articles.push(article({ status: 'draft' }), article({ lang: 'es' }));
  const published = articlesFor(articles, 'en', 'blog');
  expect(published.length).toBe(14);
  expect(published[0].slug).toBe('post-13');
  expect(queryArticles(published, parseArticleSearch({ page: 99 })).items.length).toBe(4);
  expect(queryArticles(published, parseArticleSearch({ page: -1 })).page).toBe(1);
  expect(queryArticles(published, parseArticleSearch({ q: 'SPECIFIC' })).total).toBe(14);
  expect(queryArticles(published, parseArticleSearch({ category: 'community' })).total).toBe(0);
  expect(queryArticles(published, parseArticleSearch({ q: 'missing' })).total).toBe(0);
});
test('translations, neighbors, related entries and series preserve publication boundaries', () => {
  const current = article({ series: { id: 'a', title: 'A', part: 2 } });
  const older = article({
    id: 'older',
    slug: 'older',
    date: '2026-09-01',
    series: { id: 'a', title: 'A', part: 1 },
  });
  const translated = article({ lang: 'es', slug: 'ejemplo' });
  const draft = article({ lang: 'es', status: 'draft' });
  const articles = [current, older, translated, draft];
  expect(articleTranslations(articles, current).map((item) => item.slug)).toStrictEqual([
    'example',
    'ejemplo',
  ]);
  expect(articleNeighbors(articles, current).older).toBe(older);
  expect(articleNeighbors(articles, current).newer).toBe(undefined);
  expect(relatedArticles(articles, current)).toStrictEqual([older]);
  expect(seriesArticles(articles, current).map((item) => item.series!.part)).toStrictEqual([1, 2]);
  const head = articleHead(current, [current, older]);
  expect(!head.links.some((link) => 'hrefLang' in link && link.hrefLang === 'es')).toBeTruthy();
  expect(JSON.stringify(articleHead(draft, articles).meta)).toMatch(/noindex/);
});
test('RSS escapes XML and never includes drafts', () => {
  const xml = rssFeed(
    [article({ title: 'A & <B>' }), article({ title: 'Private sentinel', status: 'draft' })],
    'en',
    'blog',
    'https://glauxconsole.dev',
  );
  expect(xml).toMatch(/A &amp; &lt;B&gt;/);
  expect(xml).not.toMatch(/Private sentinel/);
  expect((xml.match(/<item>/g) ?? []).length).toBe(1);
});
test('calendar handles offsets, injection characters and UTF-8 folding', () => {
  const value = calendarFile({
    title: 'Test, only;\n' + 'á'.repeat(90),
    start: '2000-01-01T12:00:00-03:00',
    end: '2000-01-01T13:00:00-03:00',
    location: 'Local test',
  });
  expect(value).toMatch(/DTSTART:20000101T150000Z/);
  expect(value).toMatch(/Test\\, only\\;\\n/);
  for (const line of value.split('\r\n')) expect(Buffer.byteLength(line) <= 75).toBeTruthy();
  expect(() =>
    calendarFile({ title: 'Test', start: '2000-01-01', end: '2000-01-02', location: 'Test' }),
  ).toThrow();
});
test('the component demo includes every editorial block and is never publishable', () => {
  for (const lang of ['en', 'es']) {
    const entry = parseContent(
      path.resolve(`content/editorial/${lang}/blog/component-demo.mdx`),
      path.resolve('content/editorial'),
    );
    expect(entry.article.status).toBe('draft');
    expect(entry.article.date).toBe(undefined);
    for (const component of [
      'ArticleGallery',
      'ImageComparison',
      'ArticleVideo',
      'AnimatedClip',
      'EventCard',
      'Metric',
      'Milestone',
      'Tabs',
      'TypeTable',
      'InlineTOC',
      'EditorialNotice',
      'ResourceCard',
      'GameCard',
    ])
      expect(entry.body.includes(`<${component}`), component).toBeTruthy();
  }
});

test('reduced motion pauses initially and on changes, never resumes and removes listeners', async () => {
  const { pauseOnReducedMotion } = await import('@/lib/editorial/media');
  class Preference extends EventTarget {
    matches = true;
  }
  const preference = new Preference();
  let pauses = 0;
  const cleanup = pauseOnReducedMotion(preference as unknown as MediaQueryList, () => {
    pauses++;
  });
  expect(pauses).toBe(1);
  preference.matches = false;
  preference.dispatchEvent(new Event('change'));
  expect(pauses).toBe(1);
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  expect(pauses).toBe(2);
  cleanup();
  preference.dispatchEvent(new Event('change'));
  expect(pauses).toBe(2);
});

test('development media supports bounded, open and suffix byte ranges for native seeking', async () => {
  const { assetRange } = await import('@/lib/editorial/asset-range');
  expect(assetRange('bytes=0-9', 100)).toStrictEqual({ start: 0, end: 9 });
  expect(assetRange('bytes=50-', 100)).toStrictEqual({ start: 50, end: 99 });
  expect(assetRange('bytes=-10', 100)).toStrictEqual({ start: 90, end: 99 });
  expect(assetRange('bytes=0-999', 100)).toStrictEqual({ start: 0, end: 99 });
  expect(assetRange(undefined, 100)).toBe(undefined);
  for (const value of ['bytes=100-', 'bytes=9-1', 'bytes=-0', 'bytes=0-1,5-6', 'bytes=-'])
    expect(() => assetRange(value, 100)).toThrow();
});

test('search defaults do not introduce redirects on canonical list URLs', async () => {
  const { validateArticleSearch } = await import('@/lib/editorial/catalog');
  expect(validateArticleSearch({})).toStrictEqual({});
  expect(
    validateArticleSearch({ q: '', category: '', page: '1', unknown: 'discard' }),
  ).toStrictEqual({});
  expect(validateArticleSearch({ q: 'shell', category: 'devlog', page: '2' })).toStrictEqual({
    q: 'shell',
    category: 'devlog',
    page: 2,
  });
});
