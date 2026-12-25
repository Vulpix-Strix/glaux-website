import { articles } from 'virtual:editorial';

import { siteUrl } from '@/lib/site';
import { isLocale } from '@/paraglide/runtime';

import { rssFeed } from './catalog';
import type { EditorialSection } from './model';

export function feedResponse(lang: string, section: EditorialSection) {
  if (!isLocale(lang)) return new Response(null, { status: 404 });
  return new Response(rssFeed(articles, lang, section, siteUrl), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
