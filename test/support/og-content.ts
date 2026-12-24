import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { root, tempDir, writeTree } from './files.ts';

export const screenshot = path.join(root, 'public/images/landing/signal-lost-gameplay.png');
const article = (title: string, extra = '') =>
  `---\nid: ${title.toLowerCase().replace(/\W+/g, '-')}\ntitle: ${title}\ndescription: Test fixture only\nstatus: published\ndate: 2026-10-01\ncategories: [development]\n${extra}---\n\nBody.\n`;

/** Published and draft articles in both languages, and a manual with two versions. */
export function ogContent() {
  const dir = tempDir();
  const editorial = writeTree(path.join(dir, 'editorial'), {
    'en/news/with-cover.mdx': article(
      'Meet the cover',
      'cover:\n  src: asset:with-cover/shot.png\n  alt: A screenshot\n  width: 320\n  height: 240\n',
    ),
    'es/news/sin-portada.mdx': article('Una noticia sin portada'),
    'en/blog/devlog-twelve.mdx': article('Devlog twelve', 'number: 12\n'),
    'en/news/cover-and-og.mdx': article(
      'Cover and card',
      'cover:\n  src: asset:with-cover/shot.png\n  alt: Cover alt\nogImage:\n  src: asset:custom/card.png\n  alt: Card alt\n',
    ),
    'en/news/og-only.mdx': article('Only a card', 'ogImage:\n  src: asset:custom/card.png\n'),
    'en/news/og-unknown-size.mdx': article(
      'Card of unknown size',
      'ogImage:\n  src: asset:custom/card.svg\n',
    ),
    'en/blog/secret.mdx': article('Secret draft').replace('status: published', 'status: draft'),
  });
  for (const folder of ['with-cover', 'custom'])
    mkdirSync(path.join(editorial, 'assets', folder), { recursive: true });
  copyFileSync(screenshot, path.join(editorial, 'assets/with-cover/shot.png'));
  copyFileSync(screenshot, path.join(editorial, 'assets/custom/card.png'));
  writeFileSync(
    path.join(editorial, 'assets/custom/card.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg"/>',
  );
  const page = (id: string, title: string, description?: string) => ({
    id,
    title,
    ...(description ? { description } : {}),
    titleAnchor: id,
    anchors: [],
  });
  const manifest = (languages: object) => JSON.stringify({ languages, order: {}, missing: {} });
  const docs = writeTree(path.join(dir, 'docs'), {
    'versions.json': JSON.stringify({
      repository: 'https://github.com/example/glaux.git',
      default: 'v0.1.0',
      versions: [
        { id: 'v0.1.0', kind: 'release', tag: 'v0.1.0', commit: 'a'.repeat(40) },
        { id: 'dev', kind: 'development', commit: 'b'.repeat(40) },
      ],
    }),
    'v0.1.0/manifest.json': manifest({
      en: { 'guide/index': page('guide/index', 'Glaux guide') },
      es: { 'guide/index': page('guide/index', 'Guia') },
    }),
    'dev/manifest.json': manifest({
      en: {
        'api/graphics/spr': page('api/graphics/spr', 'spr', 'Draws a sprite. Second sentence.'),
        'guide/index': page('guide/index', 'Glaux guide'),
      },
    }),
  });
  return { editorial, docs, publicDir: path.join(root, 'public') };
}
