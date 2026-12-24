import { existsSync } from 'node:fs';

import { expect, test } from 'vitest';

import { apiLinks, documentationLinks } from '@/lib/landing/navigation';

import { publishedDocs } from '../support/synced.ts';

test('every manual page the landing links to is published', () => {
  for (const { slug } of [...documentationLinks, ...apiLinks]) {
    expect(
      existsSync(`${publishedDocs}/en/${slug}.md`) ||
        existsSync(`${publishedDocs}/en/${slug}/index.md`),
      slug,
    ).toBe(true);
  }
});
