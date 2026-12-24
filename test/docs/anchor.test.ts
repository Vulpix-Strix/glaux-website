import path from 'node:path';

import { expect, test } from 'vitest';

import { assignAnchors, glauxAnchor } from '@/lib/glaux/anchor';
import { syncDocs } from '@/lib/glaux/sync';

import { fixtures, tempDir } from '../support/files.ts';
import { render } from '../support/render.ts';

// The same cases as `anchors_handle_punctuation_and_unicode` in
// crates/glaux-docs/src/page/blocks/tests.rs, whose expectations Rust produced.
const cases: [string, string][] = [
  ["Don't panic", 'don-t-panic'],
  ['snake_case_name', 'snake-case-name'],
  ['A & B', 'a-b'],
  ['C++ vs. C#', 'c-vs-c'],
  ['Año nuevo', 'año-nuevo'],
  ['日本語 の 見出し', '日本語-の-見出し'],
  ['Ⅷ chapter', 'ⅷ-chapter'],
  ['½ cup', '½-cup'],
  ['İstanbul', 'i̇stanbul'],
  ['!!!', ''],
  ['--x--', 'x'],
  ['Emoji 🎮 time', 'emoji-time'],
  ['Café', 'cafe'],
  ['हिन्दी', 'हिन-दी'],
  ['Straße', 'straße'],
  ['ΣΑΣ', 'σασ'],
  ['x​y', 'x-y'],
  ['١٢٣ arabic digits', '١٢٣-arabic-digits'],
  ['Parameters', 'parameters'],
  ['The game loop', 'the-game-loop'],
  ['  A -- B! ', 'a-b'],
  ['Éxito', 'éxito'],
];

test.for(cases)('the anchor of %j is %j, as in Glaux', ([title, expected]) => {
  expect(glauxAnchor(title)).toBe(expected);
});

test('the first holder of an anchor keeps it and repeats get another unique id', () => {
  const { anchors, ids, title } = assignAnchors('Title', ['Same', 'Same', 'Same 2', 'Same']);
  expect(title).toBe('title');
  expect(anchors).toStrictEqual(['same', 'same-2']);
  // `same-2` is a real heading, so the repeats skip it.
  expect(ids).toStrictEqual(['same', 'same-3', 'same-2', 'same-4']);
});

test('the page title counts as a heading, so a body heading repeating it cannot take its anchor', () => {
  const { anchors, ids, title } = assignAnchors('Overview', ['Overview', 'Details']);
  expect(title).toBe('overview');
  expect(anchors).toStrictEqual(['details']);
  expect(ids).toStrictEqual(['overview-2', 'details']);
});

test('headings without letters or digits, and headings Glaux does not see, still get unique ids', () => {
  const { anchors, ids } = assignAnchors('T', ['!!!', '???', 'Quote'], ['Quote', 'Other']);
  expect(anchors).toStrictEqual(['quote']);
  expect(ids).toStrictEqual(['section', 'section-2', 'quote', 'quote-2', 'other']);
});

test('the manifest records the anchors Glaux would find, not the ones Fumadocs would make', () => {
  const manifest = syncDocs(fixtures, tempDir());
  const page = manifest.languages.en['guide/anchors'];
  expect(page.title).toBe('Anchors & titles');
  expect(page.titleAnchor).toBe('anchors-titles');
  // The repeated title, the repeat of `Same` and the empty heading cannot be reached from Glaux;
  // the quoted heading is not one in Glaux's eyes.
  expect(page.anchors).toStrictEqual([
    'don-t-panic',
    'snake-case-name',
    'año-nuevo',
    'same',
    'same-2',
  ]);
});

test('the rendered headings carry the ids Glaux computes', async () => {
  const out = path.join(tempDir(), 'dev');
  syncDocs(fixtures, out);
  const html = await render(out, 'guide/anchors');
  const id = (text: string) =>
    new RegExp(`<h\\d id="([^"]+)"[^>]*><a[^>]*>${text}</a>`).exec(html)?.[1];
  expect(id("Don(?:'|&#x27;)t panic")).toBe('don-t-panic');
  expect(id('snake_case_name')).toBe('snake-case-name');
  expect(id('Año nuevo')).toBe('año-nuevo');
  expect(id('Same')).toBe('same'); // the first one
  expect(id('Same 2')).toBe('same-2');
  expect(id('Anchors &amp; titles')).toBe('anchors-titles-2'); // the title owns `anchors-titles`
  expect(id('!!!')).toBe('section');
  const ids = [...html.matchAll(/<h\d id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size, `ids are unique: ${ids.join(', ')}`).toBe(ids.length);
  expect(ids.length).toBe(9);
});

test('links to headings and to the title resolve in the rendered page', async () => {
  const out = path.join(tempDir(), 'dev');
  syncDocs(fixtures, out);
  const html = await render(out, 'guide/anchors');
  for (const href of [
    '#don-t-panic',
    '#snake-case-name',
    '#año-nuevo',
    '#same-2',
    '/en/docs/dev/guide/anchors#same',
  ]) {
    expect(html.includes(`href="${href}"`), href).toBeTruthy();
  }
  // `#anchors-titles` names the title, which is not part of the body: it opens the top of the page.
  expect(html.includes('href="#"')).toBeTruthy();
});
