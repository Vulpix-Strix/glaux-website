import { Suspense, use } from 'react';

import { loadArticleBody } from '@/lib/editorial/loader';
import type { Article } from '@/lib/editorial/model';

import { EditorialArticle } from './article';

function ArticleBody({ article }: { article: Article }) {
  const body = use(loadArticleBody(article));
  return <EditorialArticle article={article} body={body.default} toc={body.toc} />;
}

export function ArticlePage({ article }: { article: Article }) {
  return (
    <Suspense>
      <ArticleBody article={article} />
    </Suspense>
  );
}
