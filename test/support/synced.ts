import path from 'node:path';

import { defaultVersion } from '@/lib/glaux/catalog';
import { readCatalog } from '@/lib/glaux/versions';

import { root } from './files.ts';

const contentDir = path.join(root, 'content/glaux');
const published = defaultVersion(readCatalog(contentDir));

/** The synced manual of the version the site shows. `pnpm build` or `pnpm glaux:sync` writes it. */
export const publishedDocs = path.join(contentDir, published.id);
/** `docs/` of the Glaux commit that manual is synced from. */
export const glauxDocs = path.join(root, '.cache/glaux-source', published.commit, 'docs');
