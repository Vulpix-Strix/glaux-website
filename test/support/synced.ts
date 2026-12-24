import { existsSync } from 'node:fs';
import path from 'node:path';

import { CATALOG_FILE, defaultVersion, readCatalog } from '@/lib/glaux/versions';

import { root } from './files.ts';

/**
 * The version of the real manual the site shows, as the last `pnpm glaux:sync` left it. Tests
 * that need it are skipped locally before a sync, and fail in CI, which always builds first.
 */
function publishedVersion() {
  const contentDir = path.join(root, 'content/glaux');
  if (!existsSync(path.join(contentDir, CATALOG_FILE))) {
    if (process.env.CI)
      throw new Error(`${contentDir}/${CATALOG_FILE} is missing; run pnpm build before the tests`);
    return undefined;
  }
  return defaultVersion(readCatalog(contentDir));
}
const published = publishedVersion();
const missing = path.join(root, '.cache/not-synced');
/** `docs/` of the Glaux commit of the default version. */
export const glauxDocs = published
  ? path.join(root, '.cache/glaux-source', published.commit, 'docs')
  : missing;
/** The synced output of the default version, `content/glaux/<version>`. */
export const publishedDocs = published ? path.join(root, 'content/glaux', published.id) : missing;
/** The Glaux credit files `pnpm glaux:sync` checked out for the default version. */
export const glauxCredits = published ? path.join(root, '.cache/glaux-credits') : missing;
// Locally, tests of the real manual are skipped when a directory is missing. CI must run them all.
if (process.env.CI)
  for (const dir of [glauxDocs, publishedDocs, glauxCredits])
    if (!existsSync(dir)) throw new Error(`${dir} is missing; run pnpm build before the tests`);
