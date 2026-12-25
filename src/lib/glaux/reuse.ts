import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { GLAUX_CREDITS_FILES, type GlauxSource } from '../credits/glaux.ts';
import { defaultVersion, type Catalog } from './catalog.ts';
import { readManifest } from './manifest.ts';
import { readCatalog } from './versions.ts';

/**
 * The catalog of the last sync, or `undefined` when the site has to be synced again. It is
 * returned when the manifest of every version names that version and its commit, every page the
 * manifests list exists, and the credits files can be parsed and name the default version and its
 * commit. Page contents, images and the API catalog are not checked, nor whether Glaux has
 * something newer.
 */
export function reusableCatalog(contentDir: string, creditsDir: string): Catalog | undefined {
  try {
    const catalog = readCatalog(contentDir);
    for (const { id, commit } of catalog.versions) {
      const { source, languages } = readManifest(path.join(contentDir, id, 'manifest.json'));
      if (source?.version !== id || source.commit !== commit) return undefined;
      for (const [lang, pages] of Object.entries(languages))
        for (const page of Object.keys(pages))
          if (!existsSync(path.join(contentDir, id, lang, `${page}.md`))) return undefined;
    }
    const { id, commit } = defaultVersion(catalog);
    const credits = Object.fromEntries(
      GLAUX_CREDITS_FILES.map((name) => [
        name,
        JSON.parse(readFileSync(path.join(creditsDir, name), 'utf8')) as unknown,
      ]),
    );
    const { source } = credits['glaux.json'] as { source: GlauxSource };
    return source.version === id && source.commit === commit ? catalog : undefined;
  } catch {
    // A missing or damaged file is a reason to sync, which reports any real problem.
    return undefined;
  }
}
