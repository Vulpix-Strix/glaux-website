import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { fetchCredits, GLAUX_FILES } from '@/lib/credits/glaux';

import { tempDir, walk } from '../support/files.ts';
import { gitRepository } from '../support/git.ts';

const files = Object.values(GLAUX_FILES);

function glaux() {
  const { repo, commit } = gitRepository();
  const revision = commit('credits', {
    ...Object.fromEntries(files.map((file) => [file, `content of ${file}`])),
    'docs/en/guide/index.md': '# Guide\n',
  });
  return { repo, commit, revision };
}

const checkedOut = (dir: string) =>
  walk(dir)
    .map((file) => path.relative(dir, file))
    .filter((file) => !file.startsWith('.git'))
    .sort();

test('only the credit files of the commit are checked out, and a copy at it is reused', () => {
  const { repo, revision } = glaux();
  const dir = path.join(tempDir(), 'credits');
  expect(fetchCredits({ repository: repo, commit: revision }, dir)).toBe(dir);
  expect(checkedOut(dir)).toStrictEqual([...files].sort());

  writeFileSync(path.join(dir, 'reused'), '');
  fetchCredits({ repository: repo, commit: revision }, dir);
  expect(existsSync(path.join(dir, 'reused'))).toBe(true);
});

test('a commit that cannot be fetched is named, and leaves no checkout behind', () => {
  const { repo } = glaux();
  const dir = path.join(tempDir(), 'credits');
  expect(() => fetchCredits({ repository: repo, commit: 'b'.repeat(40) }, dir)).toThrow(
    /^cannot fetch Glaux commit b{40} from .+: git fetch failed/,
  );
  expect(existsSync(dir)).toBe(false);
});

test('a commit without a credit file is an error', () => {
  const { repo, commit } = gitRepository();
  const revision = commit('docs only', { 'docs/en/guide/index.md': '# Guide\n' });
  const dir = path.join(tempDir(), 'credits');
  expect(() => fetchCredits({ repository: repo, commit: revision }, dir)).toThrow(/has no /);
});
