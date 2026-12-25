import { createFileRoute } from '@tanstack/react-router';

import { EditorialListing } from '@/components/editorial/listing';
import { parseArticleSearch, validateArticleSearch } from '@/lib/editorial/catalog';
import { listingHead } from '@/lib/editorial/listing-head';
import { toSiteLocale } from '@/lib/locale';

export const Route = createFileRoute('/$lang/blog/')({
  validateSearch: validateArticleSearch,
  head: ({ params }) => listingHead(toSiteLocale(params.lang), 'blog'),
  component: Page,
});
function Page() {
  const { lang } = Route.useParams();
  return (
    <EditorialListing
      lang={toSiteLocale(lang)}
      section="blog"
      search={parseArticleSearch(Route.useSearch())}
    />
  );
}
