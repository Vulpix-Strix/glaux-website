import { notFound } from '@tanstack/react-router';
import { articles, articleModules } from 'virtual:editorial';

import type { Article, EditorialSection } from './model';
interface Request {
  body: ReturnType<(typeof articleModules)[string]>;
  failed: boolean;
}
const requests = new Map<string, Request>();

/**
 * Loads the body of an article once. Only `retry` replaces a failed request: the article page
 * calls this while rendering, and a new promise on every render would keep it loading forever.
 */
export function loadArticleBody(article: Article, { retry = false } = {}) {
  const key = `${article.lang}/${article.section}/${article.slug}`;
  let request = requests.get(key);
  if (!request || (retry && request.failed)) {
    const created: Request = { body: articleModules[key](), failed: false };
    created.body.catch(() => (created.failed = true));
    requests.set(key, (request = created));
  }
  return request.body;
}
export function articleLoader(section: EditorialSection) {
  return async ({ params }: { params: { lang: string; slug: string } }) => {
    const article = articles.find(
      (item) => item.lang === params.lang && item.section === section && item.slug === params.slug,
    );
    if (!article || (!import.meta.env.DEV && article.status !== 'published')) throw notFound();
    await loadArticleBody(article, { retry: true });
    return { article };
  };
}
