import { createFileRoute } from '@tanstack/react-router';
import { articles } from 'virtual:editorial';

import { rssFeed } from '@/lib/editorial/catalog';
import { siteUrl } from '@/lib/site';
import { isLocale } from '@/paraglide/runtime';
export const Route = createFileRoute('/$lang/blog/rss.xml')({
  server: {
    handlers: {
      GET: ({ params }) => {
        if (!isLocale(params.lang)) return new Response(null, { status: 404 });
        return new Response(rssFeed(articles, params.lang, 'blog', siteUrl), {
          headers: {
            'Content-Type': 'application/rss+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        });
      },
    },
  },
});
