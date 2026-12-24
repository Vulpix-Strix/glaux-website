import { expect, test } from 'vitest';

import {
  familyCounts,
  filterEntries,
  licenseFamilies,
  licenseFamily,
  type CreditEntry,
} from '@/lib/credits/browse';

const entry = (name: string, license: string, author?: string) =>
  ({ name, license, author }) as CreditEntry;
const entries = [
  entry('@babel/core', 'MIT', 'The Babel Team'),
  entry('serde_core', 'MIT OR Apache-2.0'),
  entry('lightningcss', 'MPL-2.0'),
];

test('licenses are grouped by what a reader would check first', () => {
  expect(licenseFamily('MIT')).toBe('mit');
  expect(licenseFamily('Apache-2.0')).toBe('apache');
  expect(licenseFamily('MIT OR Apache-2.0')).toBe('mitApache');
  expect(licenseFamily('Apache-2.0 WITH LLVM-exception OR Apache-2.0 OR MIT')).toBe('mitApache');
  expect(licenseFamily('LGPL-3.0-or-later')).toBe('copyleft');
  expect(licenseFamily('MPL-2.0')).toBe('copyleft');
  expect(licenseFamily('ISC')).toBe('other');
  expect(licenseFamily('')).toBe('other');
});

test('family counts add up to the entries that match the query', () => {
  for (const query of ['', 'core', 'nothing']) {
    const counts = familyCounts(entries, query);
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    expect(total).toBe(filterEntries(entries, query, 'all').length);
    for (const family of licenseFamilies)
      expect(filterEntries(entries, query, family)).toHaveLength(counts[family]);
  }
});

test('search matches names and npm authors, ignoring case', () => {
  const names = (query: string) => filterEntries(entries, query, 'all').map((e) => e.name);
  expect(names('CORE')).toStrictEqual(['@babel/core', 'serde_core']);
  expect(names('the babel team')).toStrictEqual(['@babel/core']);
  expect(names('no such package')).toStrictEqual([]);
});
