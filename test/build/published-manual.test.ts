import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { syncDocs } from '@/lib/glaux/sync';
import { apiLinks, documentationLinks } from '@/lib/landing/navigation';

import { tempDir, walk } from '../support/files.ts';
import { glauxDocs, publishedDocs } from '../support/synced.ts';

// The checks against the real manual of Glaux, which `pnpm build` downloads. The rules of the
// synchronization have their own tests with local fixtures.

test('no page or folder of the published manual is left out', () => {
  const out = tempDir();
  const manifest = syncDocs(glauxDocs, out);
  const languages = readdirSync(glauxDocs, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => walk(path.join(glauxDocs, name)).some((file) => file.endsWith('.md')));
  expect(languages).toContain('en');
  expect(Object.keys(manifest.languages).sort()).toStrictEqual(languages.sort());
  const { en } = manifest.order;
  expect(en[0]).toBe('guide/index');
  expect([...en].sort()).toStrictEqual(Object.keys(manifest.languages.en).sort());
  expect(en.indexOf('guide/game-loop')).toBeLessThan(en.indexOf('api/index'));

  for (const lang of languages) {
    const source = path.join(glauxDocs, lang);
    const pages = walk(source)
      .filter((file) => file.endsWith('.md'))
      .map((file) => path.relative(source, file).replace(/\.md$/, ''));
    expect(Object.keys(manifest.languages[lang]).sort()).toStrictEqual(pages.sort());
    // A translation also orders the pages it takes from English.
    expect(manifest.order[lang]).toStrictEqual(expect.arrayContaining(pages));
    expect(new Set(manifest.order[lang]).size).toBe(manifest.order[lang].length);

    // The navigation only shows what each folder's `meta.json` lists.
    const folders = new Set(['.']);
    for (const page of pages)
      for (let dir = path.dirname(page); dir !== '.'; dir = path.dirname(dir)) folders.add(dir);
    for (const folder of folders) {
      const children = [...pages, ...folders].filter(
        (entry) => entry !== '.' && path.dirname(entry) === folder,
      );
      const listed = new Set(
        children.map((entry) => path.basename(entry)).filter((name) => name !== 'index'),
      );
      const meta = readFileSync(path.join(out, lang, folder, 'meta.json'), 'utf8');
      expect(
        (JSON.parse(meta) as { pages: string[] }).pages.sort(),
        `${lang}/${folder}`,
      ).toStrictEqual([...listed].sort());
    }
  }
});

test('every manual page the landing links to is published', () => {
  for (const { slug } of [...documentationLinks, ...apiLinks]) {
    expect(
      existsSync(`${publishedDocs}/en/${slug}.md`) ||
        existsSync(`${publishedDocs}/en/${slug}/index.md`),
      slug,
    ).toBe(true);
  }
});
