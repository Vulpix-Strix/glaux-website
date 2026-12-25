import { expect, test } from 'vitest';

import {
  articleNeighbors,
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
