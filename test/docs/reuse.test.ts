import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { writeGlauxCredits } from '@/lib/credits/generate';
import { GLAUX_FILES } from '@/lib/credits/glaux';
import { reusableCatalog } from '@/lib/glaux/reuse';
import { DEVELOPMENT, syncVersions, type Catalog } from '@/lib/glaux/versions';

import { tempDir, writeTree } from '../support/files.ts';
import { gitRepository } from '../support/git.ts';

/** What a complete sync of two versions leaves. */
function synced() {
  const { repo, commit } = gitRepository();
  const first = commit('first', { 'docs/en/guide/index.md': '# Guide\n\nFirst.\n' });
  const second = commit('second', { 'docs/en/guide/index.md': '# Guide\n\nSecond.\n' });
  const catalog: Catalog = {
    repository: repo,
    default: 'v0.1.0',
    versions: [
      { id: 'v0.1.0', kind: 'release', tag: 'v0.1.0', commit: first },
      { id: DEVELOPMENT, kind: 'development', commit: second },
    ],
  };
  const dir = tempDir();
  const content = path.join(dir, 'glaux');
  const credits = path.join(dir, 'credits');
  syncVersions(catalog, path.join(dir, 'cache'), content);
  const inventory = JSON.stringify({ texts: [], entries: [] });
  const checkout = writeTree(tempDir(), {
    [GLAUX_FILES.editorial]: '(sections: [], authors: {})',
    [GLAUX_FILES.thirdParty]: inventory,
    [GLAUX_FILES.extra]: inventory,
  });
  const writeCredits = (commitId: string) =>
    writeGlauxCredits(checkout, { repository: repo, commit: commitId, version: 'v0.1.0' }, credits);
  writeCredits(first);
  return { catalog, content, credits, second, writeCredits };
}

test('a complete sync is reused', () => {
  const { catalog, content, credits } = synced();
  expect(reusableCatalog(content, credits)).toStrictEqual(catalog);
});

test('nothing is reused before the first sync', () => {
  expect(reusableCatalog(path.join(tempDir(), 'glaux'), tempDir())).toBeUndefined();
});

test.for([
  'glaux/versions.json',
  `glaux/${DEVELOPMENT}/manifest.json`,
  `glaux/${DEVELOPMENT}/en/guide/index.md`,
  'credits/editorial.json',
  'credits/glaux.json',
  'credits/glaux-texts.json',
])('a sync without %s is not reused', (file) => {
  const { content, credits } = synced();
  rmSync(path.join(path.dirname(content), file));
  expect(reusableCatalog(content, credits)).toBeUndefined();
});

test('a damaged file is not reused', () => {
  const { content, credits } = synced();
  writeFileSync(path.join(credits, 'glaux-texts.json'), '{"texts": [');
  expect(reusableCatalog(content, credits)).toBeUndefined();
});

test('credits of another commit are not reused', () => {
  const { content, credits, second, writeCredits } = synced();
  writeCredits(second);
  expect(reusableCatalog(content, credits)).toBeUndefined();
});

test('a version synced from another commit is not reused', () => {
  const { catalog, content, credits, second } = synced();
  const [release, development] = catalog.versions;
  writeFileSync(
    path.join(content, 'versions.json'),
    JSON.stringify({ ...catalog, versions: [{ ...release, commit: second }, development] }),
  );
  expect(reusableCatalog(content, credits)).toBeUndefined();
});
