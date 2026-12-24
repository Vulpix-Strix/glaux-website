import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { syncDocs } from '@/lib/glaux/sync';

import { digest, fixtures, root, tempDir, walk, writeTree } from '../support/files.ts';
import { glauxDocs } from '../support/synced.ts';

test('pages get their title as frontmatter and keep the rest of the text', () => {
  const out = tempDir();
  syncDocs(fixtures, out);
  const read = (dir: string, file: string) => readFileSync(path.join(dir, file), 'utf8');
  const source = read(fixtures, 'en/api/thing.md');
  const page = read(out, 'en/api/thing.md');
  expect(page).toMatch(/^---\ntitle: "thing"\ndescription: "Does a thing\."\n---\n\n/);
  expect(page.endsWith(source.slice(source.indexOf('Does a thing.')))).toBe(true);

  const guide = read(out, 'en/guide/index.md');
  for (const piece of [
    '| `x`   | Column      |',
    '```luau\nlocal x = 1',
    '```rhai\nlet x = 1;',
    '> [!CAUTION]\n> Be careful.',
  ]) {
    expect(read(fixtures, 'en/guide/index.md')).toContain(piece);
    expect(guide).toContain(piece);
  }
});

test('every page is synced, and each folder lists its own with the guide section first', () => {
  const out = tempDir();
  const manifest = syncDocs(fixtures, out);
  expect(Object.keys(manifest.languages.en).sort()).toStrictEqual([
    'api/thing',
    'guide/anchors',
    'guide/index',
  ]);
  const listed = (folder: string) =>
    JSON.parse(readFileSync(path.join(out, 'en', folder, 'meta.json'), 'utf8')).pages;
  expect(listed('')).toStrictEqual(['guide', 'api']);
  // The index is the folder's own page, so it is not one of its children.
  expect(listed('guide')).toStrictEqual(['anchors']);
  expect(listed('api')).toStrictEqual(['thing']);
});

test('no page or folder of the published manual is left out', () => {
  const out = tempDir();
  const manifest = syncDocs(glauxDocs, out);
  const languages = readdirSync(glauxDocs, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => walk(path.join(glauxDocs, name)).some((file) => file.endsWith('.md')));
  expect(languages).toContain('en');
  expect(Object.keys(manifest.languages).sort()).toStrictEqual(languages.sort());

  for (const lang of languages) {
    const source = path.join(glauxDocs, lang);
    const pages = walk(source)
      .filter((file) => file.endsWith('.md'))
      .map((file) => path.relative(source, file).replace(/\.md$/, ''));
    expect(Object.keys(manifest.languages[lang]).sort()).toStrictEqual(pages.sort());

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

test('the manifest says where the documentation came from', () => {
  const source = { version: 'v1.0.0', commit: 'a'.repeat(40) };
  expect(syncDocs(fixtures, tempDir(), { source }).source).toStrictEqual(source);
});

test('syncing twice writes the same files and leaves the source alone', () => {
  const [a, b] = [tempDir(), tempDir()];
  const source = digest(fixtures);
  syncDocs(fixtures, a);
  syncDocs(fixtures, b);
  expect(digest(a)).toBe(digest(b));
  syncDocs(fixtures, a);
  expect(digest(a)).toBe(digest(b));
  expect(digest(fixtures)).toBe(source);
});

const english = { 'en/guide/a.md': '# A\n\nFirst.\n', 'en/guide/b.md': '# B\n\nSecond.\n' };

test('a published id without a page is an error', () => {
  const src = writeTree(tempDir(), { ...english, 'ids.lock': '# header\nguide/a\nguide/gone\n' });
  expect(() => syncDocs(src, tempDir())).toThrow(
    /ids\.lock: guide\/gone was published but has no en page/,
  );
});

test('every problem is listed at once, with the file and line', () => {
  const src = writeTree(tempDir(), {
    'en/a.md':
      '# A\n\nSee [x](glaux://missing) and\n\n[y](glaux://a#nope).\n\n[ref]: glaux://also-missing\n',
  });
  let message = '';
  try {
    syncDocs(src, tempDir());
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message).toMatch(/3 problem/);
  expect(message).toMatch(/en\/a\.md:3: .*missing/);
  expect(message).toMatch(/en\/a\.md:5: .*#nope/);
  expect(message).toMatch(/en\/a\.md:7: .*also-missing/);
});

test('an image must be a file in assets', () => {
  const page =
    '# A\n\n![ok](../../assets/a.png)\n\n![gone](../../assets/gone.png)\n\n![out](../../a.png)\n\n![web](https://example.com/a.png)\n';
  const src = writeTree(tempDir(), { 'en/guide/a.md': page, 'a.png': '', 'assets/a.png': '' });
  expect(() => syncDocs(src, tempDir())).toThrow(
    /2 problem.*\n.*en\/guide\/a\.md:5: no image at .*gone\.png.*\n.*en\/guide\/a\.md:7: no image at .*missing-image/,
  );
});

test('a figure is not the description of its page', () => {
  const src = writeTree(tempDir(), {
    'en/a.md': '# A\n\n![Logo](../assets/a.png)\n\nThe ![b](../assets/a.png) summary.\n',
    'assets/a.png': '',
  });
  expect(syncDocs(src, tempDir()).languages.en.a.description).toBe('The b summary.');
});

test('a failed sync does not touch the earlier output', () => {
  const out = tempDir();
  syncDocs(fixtures, out);
  const before = digest(out);
  const src = writeTree(tempDir(), { 'en/a.md': '# A\n\n[x](glaux://missing)\n' });
  expect(() => syncDocs(src, out)).toThrow(/problem/);
  expect(digest(out)).toBe(before);
});

test('English is required, because it is the fallback', () => {
  const src = writeTree(tempDir(), { 'es/a.md': '# A\n\nHola.\n' });
  expect(() => syncDocs(src, tempDir())).toThrow(/no en\/ pages/);
});

test('a translation needs an original, and untranslated pages are reported, not copied', () => {
  const out = tempDir();
  const src = writeTree(tempDir(), {
    ...english,
    'es/guide/a.md': '# A\n\nPrimero. Ver [b](glaux://guide/b).\n',
  });
  const manifest = syncDocs(src, out);
  expect(manifest.missing).toStrictEqual({ es: ['guide/b'] });
  expect(existsSync(path.join(out, 'es/guide/a.md'))).toBeTruthy();
  expect(
    !existsSync(path.join(out, 'es/guide/b.md')),
    'English text is not passed off as Spanish',
  ).toBeTruthy();
  // The order is complete for the language, the folder file lists only what it has.
  expect(manifest.order.es).toStrictEqual(['guide/a', 'guide/b']);
  expect(JSON.parse(readFileSync(path.join(out, 'es/guide/meta.json'), 'utf8'))).toStrictEqual({
    pages: ['a'],
  });
  expect(readFileSync(path.join(out, 'es/guide/a.md'), 'utf8')).toMatch(/^---\ntitle: "A"/);

  writeTree(src, { 'es/guide/orphan.md': '# O\n\nHuérfana.\n' });
  expect(() => syncDocs(src, tempDir())).toThrow(
    /es\/guide\/orphan\.md: there is no en page with this id/,
  );
});

test('a translation may reorder what it links, using its own index', () => {
  const src = writeTree(tempDir(), {
    'en/guide/index.md': '# G\n\nGo to [a](glaux://guide/a) then [b](glaux://guide/b).\n',
    ...english,
    'es/guide/index.md': '# G\n\nVe a [b](glaux://guide/b) y luego [a](glaux://guide/a).\n',
  });
  const manifest = syncDocs(src, tempDir());
  expect(manifest.order.en).toStrictEqual(['guide/index', 'guide/a', 'guide/b']);
  expect(manifest.order.es).toStrictEqual(['guide/index', 'guide/b', 'guide/a']);
});

test('a directory it did not generate is never emptied', () => {
  const out = tempDir();
  mkdirSync(path.join(out, 'mine'));
  writeFileSync(path.join(out, 'mine/file.txt'), 'keep');
  expect(() => syncDocs(fixtures, out)).toThrow(/refusing to empty/);
  expect(existsSync(path.join(out, 'mine/file.txt'))).toBeTruthy();
});

test('a page without a title is an error', () => {
  const src = tempDir();
  mkdirSync(path.join(src, 'en'));
  writeFileSync(path.join(src, 'en/x.md'), 'No heading here.\n');
  expect(() => syncDocs(src, tempDir())).toThrow(/no level 1 heading/);
});

test('generated files are ignored by git', () => {
  const files = [
    'content/glaux/versions.json',
    'content/glaux/dev/en/guide/index.md',
    'content/glaux.next/dev/manifest.json',
    `.cache/glaux-source/${'a'.repeat(40)}/docs/en/guide/index.md`,
    'public/credits/glaux.json',
  ];
  const ignored = execFileSync('git', ['check-ignore', '--no-index', ...files], {
    cwd: root,
    encoding: 'utf8',
  });
  expect(ignored.trim().split('\n')).toStrictEqual(files);
});
