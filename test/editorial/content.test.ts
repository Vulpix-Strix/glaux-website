import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { loadContent, parseContent, resolveContentAssets } from '@/lib/editorial/content';

import { tempDir, writeTree } from '../support/files.ts';
const frontmatter = (extra = '') =>
  `---\nid: example\ntitle: Test article\ndescription: Test fixture only\nstatus: published\ndate: 2026-10-01\ncategories: [devlog]\n${extra}---\n\n## A heading\n\nA paragraph for testing.\n`;
test('content validates metadata, publication dates, duplicate identities and series parts', () => {
  const dir = writeTree(tempDir(), { 'en/blog/example.mdx': frontmatter() });
  const file = path.join(dir, 'en/blog/example.mdx');
  expect(parseContent(file, dir).article.minutes).toBe(1);
  for (const [source, message] of [
    [frontmatter().replace('2026-10-01', '2026-02-30'), /date must be YYYY-MM-DD/],
    [frontmatter().replace('2026-10-01', '2026-13-01'), /example\.mdx: date must be/],
    [frontmatter().replace('2026-10-01', '2026-00-10'), /date must be/],
    [frontmatter().replace('2026-10-01', '2026-01-32'), /date must be/],
    [frontmatter().replace('status: published', 'status: unknown'), /status must be/],
    [frontmatter().replace('[devlog]', '[missing]'), /invalid categories/],
    [frontmatter() + '\nimport X from "./private.mdx";\n', /instead of imports or exports/],
  ] as const) {
    writeFileSync(file, source);
    expect(() => parseContent(file, dir)).toThrow(message);
  }
  writeFileSync(file, frontmatter('series: {id: test, title: Test, part: 1}\n'));
  writeFileSync(path.join(dir, 'en/blog/another.mdx'), frontmatter());
  expect(() => loadContent(dir, false)).toThrow(/Duplicate article identity/);
  writeFileSync(
    path.join(dir, 'en/blog/another.mdx'),
    frontmatter('series: {id: test, title: Test, part: 1}\n').replace('id: example', 'id: other'),
  );
  expect(() => loadContent(dir, false)).toThrow(/Duplicate series part/);
});
test('drafts are excluded before compilation and their exclusive assets are never registered', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/public.mdx': frontmatter(),
    'en/blog/private.mdx':
      frontmatter()
        .replace('id: example', 'id: private')
        .replace('status: published', 'status: draft') +
      '\n![Private](asset:private/private.png)\n',
    'assets/private/private.png': 'PRIVATE_ASSET_SENTINEL',
  });
  const published = loadContent(dir, false);
  const development = loadContent(dir, true);
  expect(published.length).toBe(1);
  expect(development.length).toBe(2);
  const assets = new Map();
  for (const entry of published) resolveContentAssets(entry, dir, assets);
  expect(assets.size).toBe(0);
  const draft = development.find((entry) => entry.article.status === 'draft')!;
  resolveContentAssets(draft, dir, assets);
  expect([...assets.keys()]).toStrictEqual([
    expect.stringMatching(/^\/editorial-assets\/[a-f0-9]+-private\.png$/),
  ]);
});
test('asset references are valid only inside an article folder and must exist', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/public.mdx': frontmatter(),
    'assets/example/a.png': 'A',
  });
  const [entry] = loadContent(dir, false);
  const resolve = (body: string) => {
    const assets = new Map();
    resolveContentAssets({ ...entry, body }, dir, assets);
    return [...assets.keys()];
  };
  expect(resolve('![A](asset:example/a.png)')).toStrictEqual([
    expect.stringMatching(/^\/editorial-assets\/[a-f0-9]+-a\.png$/),
  ]);
  expect(() => resolve('![A](asset:example/../../secret.png)')).toThrow(/invalid asset/);
  expect(() => resolve('<video src="asset:a.png" />')).toThrow(/invalid asset/);
  expect(() => resolve("<X items={[{ src: 'asset:example/missing.png' }]} />")).toThrow(
    /asset not found/,
  );
});
test('publishing only needs status and date: references resolve to the same URLs', () => {
  const draft = frontmatter()
    .replace('status: published\ndate: 2026-10-01\n', 'status: draft\n')
    .concat('\n![Shell](asset:example/shell.png)\n');
  const dir = writeTree(tempDir(), {
    'en/blog/example.mdx': draft,
    'assets/example/shell.png': 'SHELL',
  });
  const urls = () => {
    const assets = new Map();
    for (const entry of loadContent(dir, true)) resolveContentAssets(entry, dir, assets);
    return [...assets.keys()];
  };
  const before = urls();
  expect(before.length).toBe(1);
  writeFileSync(
    path.join(dir, 'en/blog/example.mdx'),
    draft.replace('status: draft\n', 'status: published\ndate: 2026-10-01\n'),
  );
  expect(loadContent(dir, false).length).toBe(1);
  expect(urls()).toStrictEqual(before);
});
test('an asset shared with a published article is public even when a draft also uses it', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/public.mdx': frontmatter() + '\n![Shared](asset:example/shared.png)\n',
    'en/blog/private.mdx':
      frontmatter()
        .replace('id: example', 'id: private')
        .replace('status: published', 'status: draft') +
      '\n![Shared](asset:example/shared.png)\n![Own](asset:example/own.png)\n',
    'assets/example/shared.png': 'SHARED',
    'assets/example/own.png': 'OWN',
  });
  const assets = new Map();
  for (const entry of loadContent(dir, false)) resolveContentAssets(entry, dir, assets);
  expect([...assets.keys()].map((url) => url.split('-').pop())).toStrictEqual(['shared.png']);
});
test('drafts may leave the description empty, published articles may not', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/draft.mdx': frontmatter()
      .replace('status: published\ndate: 2026-10-01\n', 'status: draft\n')
      .replace('description: Test fixture only', 'description: ""'),
  });
  const file = path.join(dir, 'en/blog/draft.mdx');
  expect(parseContent(file, dir).article.description).toBe('');
  writeFileSync(file, frontmatter().replace('description: Test fixture only', 'description: ""'));
  expect(() => parseContent(file, dir)).toThrow(/description/);
});
test('an invalid reference in a resource field names the article and the reference', () => {
  const dir = writeTree(tempDir(), {
    'en/blog/public.mdx': frontmatter(),
    'assets/example/a.png': 'A',
    'assets/example/my photo.png': 'B',
  });
  const [entry] = loadContent(dir, false);
  for (const body of [
    '<ArticleFigure src="asset:example/my photo.png" />',
    "<ArticleGallery images={[{ src: 'asset:example/my photo.png' }]} />",
    '![Alt](<asset:example/my photo.png>)',
    '<ArticleVideo poster={`asset:example/my photo.png`} />',
    "<ArticleVideo poster={`asset:example/${'a'}.png`} />",
    '<ArticleVideo poster={`asset:example/a.png?v=${1}`} />',
    '<ArticleVideo poster={`asset:example/a.png#t=${1}`} />',
    "<ArticleFigure src={'asset:example/' + 'a.png'} />",
  ])
    expect(() => resolveContentAssets({ ...entry, body }, dir, new Map())).toThrow(
      /public\.mdx: invalid asset reference asset:example\//,
    );
});
