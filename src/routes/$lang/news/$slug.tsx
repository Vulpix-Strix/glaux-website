import { createFileRoute } from '@tanstack/react-router';
import { use, Suspense } from 'react';
import { articles } from 'virtual:editorial';

import { EditorialArticle } from '@/components/editorial/article';
import { articleLoader, loadArticleBody } from '@/lib/editorial/loader';
import { articleHead } from '@/lib/editorial/metadata';

export const Route = createFileRoute('/$lang/news/$slug')({
  loader: articleLoader('news'),
  head: ({ loaderData }) => (loaderData ? articleHead(loaderData.article, articles) : {}),
  component: () => (
    <Suspense>
      <Page />
    </Suspense>
  ),
});
function Page() {
  const { article } = Route.useLoaderData();
  const body = use(loadArticleBody(article));
  return <EditorialArticle article={article} body={body.default} toc={body.toc} />;
}
