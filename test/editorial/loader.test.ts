import { beforeEach, expect, test, vi } from 'vitest';

const load = vi.hoisted(() => vi.fn<() => Promise<unknown>>());
vi.mock('virtual:editorial', () => {
  const article = { lang: 'en', section: 'blog', slug: 'a', status: 'published' };
  return { articles: [article], articleModules: { 'en/blog/a': load } };
});

beforeEach(() => {
  vi.resetModules();
  load.mockReset();
});

async function setup() {
  const { articleLoader, loadArticleBody } = await import('@/lib/editorial/loader');
  const { articles } = await import('virtual:editorial');
  return {
    open: () => articleLoader('blog')({ params: { lang: 'en', slug: 'a' } }),
    render: () => loadArticleBody(articles[0]),
  };
}

test('concurrent and later requests share one successful load', async () => {
  load.mockResolvedValue({});
  const { open } = await setup();
  await Promise.all([open(), open()]);
  await open();
  expect(load).toHaveBeenCalledTimes(1);
});

test('a failed load is retried by the next navigation, never by rendering', async () => {
  load.mockRejectedValueOnce(new Error('chunk')).mockResolvedValue({});
  const { open, render } = await setup();
  const failed = render();
  await expect(failed).rejects.toThrow('chunk');
  expect(render()).toBe(failed);
  await open();
  expect(load).toHaveBeenCalledTimes(2);
});
