import { createLink, Link } from '@tanstack/react-router';
import type { ComponentPropsWithRef } from 'react';

import { buttonClasses } from '@/components/site/primitives';
import { validateArticleSearch, type ArticleSearch } from '@/lib/editorial/catalog';
import { categories, type Article, type EditorialSection } from '@/lib/editorial/model';
import { m } from '@/paraglide/messages';
import type { Locale } from '@/paraglide/runtime';

interface ListingLink {
  lang: Locale;
  section: EditorialSection;
  search: ArticleSearch;
}

export function ArticleSearchForm({ search }: { search: ArticleSearch }) {
  return (
    <search className="w-full max-w-sm">
      <form>
        <label className="mb-2 block text-sm font-semibold" htmlFor="article-search">
          {m.editorial_search()}
        </label>
        <div className="flex gap-2">
          <input
            id="article-search"
            name="q"
            type="search"
            defaultValue={search.q}
            className="min-h-11 min-w-0 flex-1 rounded-gx border border-gx-border-strong bg-gx-surface px-3"
          />
          {search.category && <input type="hidden" name="category" value={search.category} />}
          <button className={buttonClasses} type="submit">
            {m.editorial_search()}
          </button>
        </div>
      </form>
    </search>
  );
}

// The router marks any link to the current URL as `aria-current="page"`, which here belongs to the
// pagination. An active filter is current in the plain sense.
const FilterLink = createLink(
  ({ selected, children, ...props }: ComponentPropsWithRef<'a'> & { selected: boolean }) => (
    <a {...props} aria-current={selected ? 'true' : undefined}>
      {children}
    </a>
  ),
);

/** Links to the topics the section has articles about, with how many there are of each. */
export function CategoryFilter({
  lang,
  section,
  search,
  articles,
}: ListingLink & { articles: Article[] }) {
  const topics = categories
    .map((category) => ({
      category,
      count: articles.filter((article) => article.categories.includes(category)).length,
    }))
    .filter((topic) => topic.count > 0);
  if (!topics.length) return null;
  const filters = [{ category: '' as const, count: articles.length }, ...topics];
  return (
    <nav aria-label={m.editorial_categories()} className="mb-10 flex flex-wrap gap-2">
      {filters.map(({ category, count }) => (
        <FilterLink
          key={category}
          to={`/$lang/${section}`}
          params={{ lang }}
          search={validateArticleSearch({ q: search.q, category, page: 1 })}
          // A partial match would also mark links whose search is a subset of the URL.
          activeOptions={{ exact: true }}
          selected={search.category === category}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-gx-border-strong px-4 text-sm font-semibold hover:bg-gx-hover aria-[current=true]:border-gx-accent aria-[current=true]:bg-gx-accent-subtle aria-[current=true]:shadow-[inset_0_0_0_1px_var(--gx-accent)]"
        >
          {category ? m[`editorial_topics_${category}`]() : m.editorial_all()}
          <span className="text-gx-muted">{count}</span>
        </FilterLink>
      ))}
    </nav>
  );
}

export function Pagination({
  lang,
  section,
  search,
  page,
  pages,
}: ListingLink & { page: number; pages: number }) {
  if (pages <= 1) return null;
  return (
    <nav
      aria-label={m.editorial_archive()}
      className="mt-10 flex flex-wrap items-center justify-center gap-3"
    >
      {Array.from({ length: pages }, (_, i) => i + 1).map((number) => (
        <Link
          key={number}
          to={`/$lang/${section}`}
          params={{ lang }}
          search={validateArticleSearch({ ...search, page: number })}
          activeOptions={{ exact: true }}
          aria-current={number === page ? 'page' : undefined}
          className="inline-grid size-11 place-items-center rounded-gx border border-gx-border aria-[current=page]:border-gx-accent aria-[current=page]:bg-gx-accent aria-[current=page]:text-gx-on-accent"
        >
          {number}
        </Link>
      ))}
    </nav>
  );
}
