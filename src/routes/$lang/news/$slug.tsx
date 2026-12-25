import { createFileRoute } from '@tanstack/react-router';
import { articles } from 'virtual:editorial';

import { ArticlePage } from '@/components/editorial/article-page';
import { articleLoader } from '@/lib/editorial/loader';
import { articleHead } from '@/lib/editorial/metadata';

export const Route = createFileRoute('/$lang/news/$slug')({
  loader: articleLoader('news'),
  head: ({ loaderData }) => (loaderData ? articleHead(loaderData.article, articles) : {}),
  component: Page,
});
function Page() {
  const { article } = Route.useLoaderData();
  return <ArticlePage article={article} />;
}
