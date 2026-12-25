import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  interface ProvidedContext {
    tempRoot: string;
  }
}

/** Gives each run its own directory for `tempDir`, and removes it when the run ends. */
export default function setup(project: TestProject) {
  const tempRoot = mkdtempSync(path.join(tmpdir(), 'glaux-website-'));
  project.provide('tempRoot', tempRoot);
  return () => rmSync(tempRoot, { recursive: true, force: true });
}
