import { expect, test } from 'vitest';

import { decodeMarkdownUrl, getPageMarkdownUrl } from '@/lib/docs/urls';

test('the Markdown URL of a page decodes back to its slugs, the root included', () => {
  for (const slugs of [['guide', 'getting-started'], []]) {
    const { segments, url } = getPageMarkdownUrl({ slugs, locale: 'en' });
    expect(url).toBe(`/en/docs/${segments.join('/')}`);
    expect(decodeMarkdownUrl(segments)).toStrictEqual(slugs);
  }
});
