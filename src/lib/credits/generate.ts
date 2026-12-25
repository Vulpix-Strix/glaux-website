import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { GLAUX_CREDITS_FILES, buildGlauxFiles, readGlauxFiles } from './glaux.ts';
import type { GlauxSource } from './glaux.ts';
import {
  REFERENCE,
  buildNpm,
  parseOverrides,
  readComponents,
  readLockfile,
  readPnpm,
} from './npm.ts';

/**
 * Where the generated credit data lives. It is served as it is, so a page never builds it. The
 * npm files are committed; the Glaux files come from `pnpm glaux:sync`, which runs before every
 * build.
 */
export const OUT_DIR = 'public/credits';
/** Hand-written overrides for npm packages that ship no license text, and the texts themselves. */
export const OVERRIDES_FILE = 'credits/overrides.json';
export const OVERRIDES_TEXTS = 'credits/texts';

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** The npm files, by name below {@link OUT_DIR}. Reads pnpm and the installed packages. */
export function generateNpm(root: string): Record<string, string> {
  const pnpm = readPnpm(root);
  const overrides = parseOverrides(readFileSync(path.join(root, OVERRIDES_FILE), 'utf8'));
  const npm = buildNpm(
    readComponents(pnpm.sbom, pnpm.licenses),
    readLockfile(pnpm.lockfile),
    overrides,
    (file) => readFileSync(path.join(root, OVERRIDES_TEXTS, file), 'utf8'),
  );
  return {
    'npm.json': json({
      platform: `${REFERENCE.os}-${REFERENCE.cpu}-${REFERENCE.libc}`,
      entries: npm.entries,
      omitted: npm.omitted,
    }),
    'npm-texts.json': json({ texts: npm.texts }),
  };
}

/**
 * Writes the Glaux files to `outDir` from a checkout of its credit files. `glaux.json` is removed
 * first and written last, so an interrupted run is not taken for a complete one.
 */
export function writeGlauxCredits(glauxDir: string, source: GlauxSource, outDir: string): void {
  const files = buildGlauxFiles(readGlauxFiles(glauxDir), source);
  mkdirSync(outDir, { recursive: true });
  rmSync(path.join(outDir, 'glaux.json'), { force: true });
  for (const name of GLAUX_CREDITS_FILES) writeFileSync(path.join(outDir, name), json(files[name]));
}
