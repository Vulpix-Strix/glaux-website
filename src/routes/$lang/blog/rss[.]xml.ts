import { createFileRoute } from '@tanstack/react-router';

import { feedResponse } from '@/lib/editorial/feed';

export const Route = createFileRoute('/$lang/blog/rss.xml')({
  server: {
    handlers: { GET: ({ params }) => feedResponse(params.lang, 'blog') },
  },
});
