import { writeGlauxCredits } from '@/lib/credits/generate';
import { GLAUX_FILES } from '@/lib/credits/glaux';
import type { Revision } from '@/lib/glaux/checkout';

import { tempDir, writeTree } from './files.ts';

/** Writes to `outDir` the credits of a Glaux commit whose inventory is empty. */
export function writeEmptyCredits(revision: Revision, outDir: string): void {
  const inventory = JSON.stringify({ texts: [], entries: [] });
  const checkout = writeTree(tempDir(), {
    [GLAUX_FILES.editorial]: '(sections: [], authors: {})',
    [GLAUX_FILES.thirdParty]: inventory,
    [GLAUX_FILES.extra]: inventory,
  });
  writeGlauxCredits(checkout, { ...revision, version: 'v0.1.0' }, outDir);
}
