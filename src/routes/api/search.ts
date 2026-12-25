import { createFileRoute } from '@tanstack/react-router';
import { createFromSource } from 'fumadocs-core/search/server';

import { catalog, getSource, isVersion } from '@/lib/docs/source';
import { defaultLanguage, isPublishedLanguage } from '@/lib/i18n';

type SearchServer = ReturnType<typeof createFromSource>;
const servers = new Map<string, SearchServer>();

/** One index per version, built on first use, so results never mix versions. */
function searchServer(version: string): SearchServer {
  let server = servers.get(version);
  if (!server) {
    server = createFromSource(getSource(version));
    servers.set(version, server);
  }
  return server;
}

export const Route = createFileRoute('/api/search')({
  server: {
    handlers: {
      // The search dialog sends the version as `tag`. Without one, the recommended version is searched.
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const version = url.searchParams.get('tag') ?? catalog.default;
        if (!isVersion(version)) return new Response(null, { status: 400 });
        url.searchParams.delete('tag');
        if (!isPublishedLanguage(url.searchParams.get('locale') ?? undefined))
          url.searchParams.set('locale', defaultLanguage);
        return searchServer(version).GET(new Request(url, request));
      },
    },
  },
});
