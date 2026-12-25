// Usage: node scripts/sync-glaux.ts [--reuse]
// Discovers the published Glaux releases and the development branch on GitHub, and writes the
// documentation of each one to content/glaux/ and the credits of the default one to
// public/credits/. GITHUB_TOKEN, when set, raises the rate limit of the GitHub API.
// --reuse keeps the result of an earlier sync when it is complete, without using the network. It
// has no effect when CI is set, so what is published always comes from a new sync.
import path from 'node:path';

import { OUT_DIR, writeGlauxCredits } from '../src/lib/credits/generate.ts';
import { fetchCredits } from '../src/lib/credits/glaux.ts';
import { defaultVersion } from '../src/lib/glaux/catalog.ts';
import { reusableCatalog } from '../src/lib/glaux/reuse.ts';
import {
  GLAUX_REPOSITORY,
  discoverVersions,
  listReleases,
  syncVersions,
} from '../src/lib/glaux/versions.ts';

const root = path.resolve(import.meta.dirname, '..');
const content = path.join(root, 'content/glaux');
const credits = path.join(root, OUT_DIR);

async function sync() {
  const catalog = discoverVersions(
    GLAUX_REPOSITORY,
    await listReleases(GLAUX_REPOSITORY, process.env.GITHUB_TOKEN),
  );
  const manifests = syncVersions(catalog, path.join(root, '.cache/glaux-source'), content);
  for (const version of catalog.versions) {
    const marker = version.id === catalog.default ? ' (default)' : '';
    console.log(`${version.id}${marker}: ${version.kind} at ${version.commit}`);
    for (const [lang, pages] of Object.entries(manifests[version.id].languages)) {
      console.log(`  ${lang}: ${Object.keys(pages).length} pages`);
      const missing = manifests[version.id].missing[lang] ?? [];
      if (missing.length > 0)
        console.warn(
          `  warning: ${lang} has no translation for ${missing.length} page(s): ${missing.join(', ')}`,
        );
    }
  }

  const { id, commit } = defaultVersion(catalog);
  const revision = { repository: catalog.repository, commit };
  const checkout = fetchCredits(revision, path.join(root, '.cache/glaux-credits'));
  writeGlauxCredits(checkout, { ...revision, version: id }, credits);
  console.log(`-> ${path.relative(root, content)}, ${OUT_DIR}`);
}

try {
  const reuse = process.argv.includes('--reuse') && !process.env.CI;
  const catalog = reuse ? reusableCatalog(content, credits) : undefined;
  if (catalog) {
    const versions = catalog.versions.map(({ id, commit }) => `${id} (${commit.slice(0, 10)})`);
    console.log(`Reusing Glaux ${versions.join(', ')}. Run \`pnpm glaux:sync\` to update it.`);
  } else {
    await sync();
  }
} catch (error) {
  console.error(`glaux:sync failed: ${(error as Error).message}`);
  process.exit(1);
}
