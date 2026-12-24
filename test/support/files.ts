import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '../..');
export const fixtures = path.join(root, 'test/fixtures/docs');

export const tempDir = () => mkdtempSync(path.join(tmpdir(), 'glaux-website-'));

/** Writes `files` (path below `dir` -> contents) and returns `dir`. */
export function writeTree(dir: string, files: Record<string, string | Buffer>): string {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  }
  return dir;
}

export function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );
}

/** A hash per file below `dir`, to compare two trees byte for byte. */
export const digest = (dir: string) =>
  walk(dir)
    .sort()
    .map(
      (f) =>
        `${path.relative(dir, f)} ${createHash('sha256').update(readFileSync(f)).digest('hex')}`,
    )
    .join('\n');
