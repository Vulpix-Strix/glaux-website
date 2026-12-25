import { expect, test } from 'vitest';

import {
  articleNeighbors,
  arrangeListing,
  articleTranslations,
  articlesFor,
  parseArticleSearch,
  queryArticles,
  relatedArticles,
  rssFeed,
  seriesArticles,
  validateArticleSearch,
} from '@/lib/editorial/catalog';
import { articleHead } from '@/lib/editorial/metadata';
import type { Article } from '@/lib/editorial/model';
import { m } from '@/paraglide/messages';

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
test('RSS channels are described in their language', () => {
  const xml = rssFeed([], 'es', 'news', 'https://glauxconsole.dev');
  expect(xml).toContain(`<title>Glaux · ${m.editorial_news({}, { locale: 'es' })}</title>`);
  expect(xml).toContain(m.editorial_news_lead({}, { locale: 'es' }));
});
test('search defaults do not introduce redirects on canonical list URLs', () => {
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

// Newest first, as `articlesFor` returns them. `post-1` is the oldest.
const archive = (length: number, featured?: number) =>
  Array.from({ length }, (_, i) =>
    article({
      id: `post-${length - i}`,
      slug: `post-${length - i}`,
      featured: length - i === featured,
    }),
  );
const ids = (articles: Article[]) => articles.map((item) => item.id);

function everyPage(published: Article[], section: 'blog' | 'news') {
  const { pages } = arrangeListing(published, section, parseArticleSearch({}));
  return Array.from({ length: pages }, (_, i) => {
    const listing = arrangeListing(published, section, parseArticleSearch({ page: i + 1 }));
    return ids([
      ...(listing.featured ? [listing.featured] : []),
      ...listing.recent,
      ...listing.items,
    ]);
  });
}

test('every article is listed exactly once across pages, with or without an old featured one', () => {
  for (const section of ['blog', 'news'] as const)
    for (const featured of [undefined, 25, 2]) {
      const published = archive(27, featured);
      const listed = everyPage(published, section);
      expect(listed.map((page) => page.length)).toStrictEqual([10, 10, 7]);
      expect(listed.flat().sort()).toStrictEqual(ids(published).sort());
    }
});

test('the first page highlights the featured article and, in the blog, three recent ones', () => {
  const published = archive(27, 2);
  const blog = arrangeListing(published, 'blog', parseArticleSearch({}));
  expect(blog.featured?.id).toBe('post-2');
  expect(ids(blog.recent)).toStrictEqual(['post-27', 'post-26', 'post-25']);
  expect(ids(blog.items).at(0)).toBe('post-24');
  const news = arrangeListing(published, 'news', parseArticleSearch({}));
  expect(news.recent).toStrictEqual([]);
  expect(ids(news.items).at(0)).toBe('post-27');
  expect(arrangeListing(archive(3), 'news', parseArticleSearch({})).featured?.id).toBe('post-3');
});

test('searching or filtering lists plain results, the featured article in date order', () => {
  const published = archive(12, 2);
  for (const input of [{ q: 'fixture' }, { category: 'devlog' }]) {
    const first = arrangeListing(published, 'blog', parseArticleSearch(input));
    expect(first).toMatchObject({ filtered: true, featured: undefined, recent: [], pages: 2 });
    const second = arrangeListing(published, 'blog', parseArticleSearch({ ...input, page: 2 }));
    expect(ids([...first.items, ...second.items])).toStrictEqual(ids(published));
  }
});

test('a page past the end shows the last one, highlighted again if it is the first', () => {
  const short = arrangeListing(archive(8), 'blog', parseArticleSearch({ page: 5 }));
  expect(short).toMatchObject({ page: 1, filtered: false });
  expect(short.featured?.id).toBe('post-8');
  const long = arrangeListing(archive(27), 'blog', parseArticleSearch({ page: 99 }));
  expect(long).toMatchObject({ page: 3, filtered: true, featured: undefined });
});
