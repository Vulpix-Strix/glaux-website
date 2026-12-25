import { pageHead } from '@/lib/landing/metadata';
import { m } from '@/paraglide/messages';
import type { Locale } from '@/paraglide/runtime';

import type { EditorialSection } from './model';

const sectionMessages = {
  news: { name: m.editorial_news, lead: m.editorial_news_lead },
  blog: { name: m.editorial_blog, lead: m.editorial_blog_lead },
};

export function listingHead(lang: Locale, section: EditorialSection) {
  const { name, lead } = sectionMessages[section];
  const title = name({}, { locale: lang });
  const head = pageHead(lang, `/${section}`, {
    title: `${title} — Glaux`,
    description: lead({}, { locale: lang }),
  });
  return {
    ...head,
    links: [
      ...head.links,
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `Glaux ${title}`,
        href: `/${lang}/${section}/rss.xml`,
      },
    ],
  };
}
