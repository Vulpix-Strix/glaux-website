import { articles } from 'virtual:editorial';

import { Container, Eyebrow, SurfaceCard } from '@/components/site/primitives';
import { arrangeListing, articlesFor, type ArticleSearch } from '@/lib/editorial/catalog';
import { articleUrl, type EditorialSection } from '@/lib/editorial/model';
import { track } from '@/lib/posthog';
import { m } from '@/paraglide/messages';
import type { Locale } from '@/paraglide/runtime';

import { ArticleCard } from './cards';
import { ArticleSearchForm, CategoryFilter, Pagination } from './listing-controls';
import { ListingSidebar, NewsExtras } from './listing-extras';
import { EditorialShell } from './shell';

export function EditorialListing({
  lang,
  section,
  search,
}: {
  lang: Locale;
  section: EditorialSection;
  search: ArticleSearch;
}) {
  const published = articlesFor(articles, lang, section);
  const listing = arrangeListing(published, section, search);
  const { featured, recent, filtered } = listing;
  // Every article of a short section can be highlighted above, which leaves the archive empty.
  const hasArchive = listing.items.length > 0;
  const showSidebar =
    section === 'blog' && (hasArchive || published.some((article) => article.series));
  const drafts = import.meta.env.DEV
    ? articles.filter(
        (article) =>
          article.lang === lang && article.section === section && article.status === 'draft',
      )
    : [];
  return (
    <EditorialShell lang={lang} page={`/${section}`}>
      <main id="main" tabIndex={-1} className="flex-1">
        <Container className="pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-reading">
              {section === 'blog' && <Eyebrow>{m.editorial_eyebrow()}</Eyebrow>}
              <h1 className="mb-4 text-5xl font-bold tracking-tight sm:text-6xl">
                {m[`editorial_${section}`]()}
              </h1>
              <p className="max-w-[55ch] text-lg leading-8 text-gx-muted">
                {section === 'news' ? m.editorial_news_lead() : m.editorial_blog_lead()}
              </p>
            </div>
            <ArticleSearchForm search={search} />
          </div>
          <CategoryFilter lang={lang} section={section} search={search} articles={published} />
          {featured && (
            <div className="mb-16">
              <ArticleCard article={featured} featured />
            </div>
          )}
          {recent.length > 0 && (
            <section className="mb-16" aria-labelledby="recent-title">
              <h2 id="recent-title" className="mb-6 text-2xl font-bold">
                {m.editorial_recent()}
              </h2>
              <div className="grid gap-4 md:grid-cols-3">
                {recent.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            </section>
          )}
          {!published.length ? (
            <SurfaceCard className="border-dashed p-8 sm:p-12">
              <h2 className="text-2xl font-semibold">{m.editorial_empty()}</h2>
              <p className="mt-3 text-gx-muted">{m.editorial_empty_text()}</p>
            </SurfaceCard>
          ) : !listing.total ? (
            <output className="block py-12 text-gx-muted">{m.editorial_no_results()}</output>
          ) : (
            <div
              className={
                hasArchive && showSidebar ? 'grid gap-12 lg:grid-cols-[minmax(0,1fr)_240px]' : ''
              }
            >
              {hasArchive && (
                <section aria-labelledby="archive-title">
                  <h2 id="archive-title" className="mb-6 text-2xl font-bold">
                    {section === 'blog' || filtered ? m.editorial_archive() : m.editorial_latest()}
                  </h2>
                  <div className={section === 'news' ? 'grid gap-4 md:grid-cols-12' : 'grid gap-5'}>
                    {listing.items.map((article, index) => (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        className={section === 'news' ? newsSpan(index) : ''}
                        compact={section === 'blog'}
                      />
                    ))}
                  </div>
                </section>
              )}
              {showSidebar && <ListingSidebar articles={published} />}
            </div>
          )}
          <Pagination
            lang={lang}
            section={section}
            search={search}
            page={listing.page}
            pages={listing.pages}
          />
          {section === 'news' && !filtered && <NewsExtras articles={published} />}
          <div className="mt-12 flex flex-wrap gap-5 text-sm font-semibold text-gx-accent">
            <a href={`/${lang}/${section}/rss.xml`}>{m.editorial_feed()}</a>
            <a href={`/${lang}/${section === 'blog' ? 'news' : 'blog'}`}>
              {section === 'blog' ? m.editorial_news() : m.editorial_blog()}
            </a>
            <a
              href="/en/docs/guide"
              hrefLang="en"
              onClick={() => track('docs_opened', { source: 'editorial_listing' })}
            >
              Docs
            </a>
          </div>
          {drafts.length > 0 && (
            <aside className="mt-10 rounded-lg border border-dashed border-gx-warning p-5">
              <p className="text-sm text-gx-muted">{m.editorial_draft()}</p>
              <ul className="mt-3 space-y-2">
                {drafts.map((article) => (
                  <li key={article.id}>
                    <a className="text-gx-accent underline" href={articleUrl(article)}>
                      {article.title}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </Container>
      </main>
    </EditorialShell>
  );
}
function newsSpan(index: number) {
  if (index % 5 === 0) return 'md:col-span-7';
  if (index % 5 === 1) return 'md:col-span-5';
  return 'md:col-span-4';
}
