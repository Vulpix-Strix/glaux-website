import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { OUT_DIR, OVERRIDES_FILE, OVERRIDES_TEXTS } from '@/lib/credits/generate';

import { root } from '../support/files.ts';

const files = ['npm.json', 'npm-texts.json', 'glaux.json', 'glaux-texts.json', 'editorial.json'];
const source = (name: string) => readFileSync(path.join(root, OUT_DIR, name), 'utf8');
const read = (name: string) => JSON.parse(source(name));
const npm = read('npm.json');
const npmTexts = read('npm-texts.json').texts;
const glaux = read('glaux.json');

test('every published entry has a license text', () => {
  const check = (entries: { name: string; text_ids: number[] }[], texts: unknown[]) => {
    for (const { name, text_ids } of entries) {
      expect(text_ids.length, `${name} has no license text`).toBeGreaterThan(0);
      expect(
        text_ids.every((id) => texts[id] !== undefined),
        `${name} points outside its texts`,
      ).toBe(true);
    }
  };
  check(npm.entries, npmTexts);
  check(
    [...glaux.libraries, ...glaux.native, ...read('editorial.json').art],
    read('glaux-texts.json').texts,
  );
  for (const text of npmTexts) {
    // A license identifier such as `MIT` is not the text of the license.
    expect(text.content.trim().split(/\s+/).length, text.title).toBeGreaterThan(15);
  }
});

test('the published files hold no local paths', () => {
  for (const name of files) expect(source(name), name).not.toMatch(/\/Users\/|\/home\/|\.pnpm/);
});

test('every override keeps a pinned official source and the text it points at', () => {
  const overrides = JSON.parse(readFileSync(path.join(root, OVERRIDES_FILE), 'utf8')).npm;
  for (const [pkg, texts] of Object.entries<{ file: string; source: string }[]>(overrides)) {
    for (const text of texts) {
      expect(
        existsSync(path.join(root, OVERRIDES_TEXTS, text.file)),
        `${pkg}: ${text.file} is missing`,
      ).toBe(true);
      expect(text.source, `${pkg}: the source is not pinned to a commit`).toMatch(
        /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\//,
      );
    }
  }
});
