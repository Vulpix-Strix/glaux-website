import { createHash } from 'node:crypto';
// Build-time only. Neither filesystem access nor MDX compilation enters the Worker.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { createProcessor } from '@mdx-js/mdx';
import { toString } from 'mdast-util-to-string';
import readingTime from 'reading-time';
import remarkGfm from 'remark-gfm';
import { parse } from 'yaml';

import { assetUrl, remarkAssetReferences, type ResolveAsset } from './asset-references.ts';
import { parseFrontmatter } from './frontmatter.ts';
import { imageSize } from './image-size.ts';
import { isEditorialSection, type Article, type OgImage } from './model.ts';

export interface ContentEntry {
  article: Article;
  body: string;
  file: string;
}
export interface ContentAsset {
  file: string;
  url: string;
  width?: number;
  height?: number;
}
export function walkContent(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walkContent(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  );
}
function parseLocation(file: string, root: string) {
  const segments = path.relative(root, file).split(path.sep);
  const [lang, section, filename] = segments;
  if (segments.length !== 3 || !['en', 'es'].includes(lang) || !isEditorialSection(section))
    throw new Error(`${file}: expected {en,es}/{news,blog}/{slug}.mdx`);
  const slug = path.basename(filename, '.mdx');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${file}: invalid slug`);
  return { lang: lang as Article['lang'], section, slug };
}
function parseBody(body: string, file: string) {
  const tree = createProcessor().parse(body);
  // Components come from the editorial registry. Imports could bypass the publication asset boundary.
  if (tree.children.some((node) => node.type === 'mdxjsEsm'))
    throw new Error(`${file}: use registered MDX components instead of imports or exports`);
  const searchText = toString(tree);
  const { words, minutes } = readingTime(searchText);
  return { words, minutes: Math.max(1, Math.ceil(minutes)), searchText };
}
export function parseContent(file: string, root: string): ContentEntry {
  const source = readFileSync(file, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(source);
  if (!match) throw new Error(`${file}: frontmatter is required`);
  const data = parse(match[1]) as Record<string, unknown>;
  if (!data || typeof data !== 'object') throw new Error(`${file}: invalid frontmatter`);
  const body = source.slice(match[0].length);
  return {
    file,
    body,
    article: {
      ...parseLocation(file, root),
      ...parseFrontmatter(data, file),
      ...parseBody(body, file),
    },
  };
}
export function loadContent(root: string, development: boolean): ContentEntry[] {
  const entries = walkContent(root)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => parseContent(file, root));
  const identities = new Set<string>();
  const parts = new Set<string>();
  for (const { article } of entries) {
    const key = `${article.lang}/${article.section}/${article.id}`;
    if (identities.has(key)) throw new Error(`Duplicate article identity: ${key}`);
    identities.add(key);
    if (article.series) {
      const part = `${article.lang}/${article.section}/${article.series.id}/${article.series.part}`;
      if (parts.has(part)) throw new Error(`Duplicate series part: ${part}`);
      parts.add(part);
    }
  }
  return entries.filter(({ article }) => development || article.status === 'published');
}
/** Registers the file behind an `asset:` reference of the article in `file`. */
export function assetResolver(
  file: string,
  root: string,
  assets: Map<string, ContentAsset>,
): ResolveAsset {
  return (name) => {
    // At least a folder and a file, with names that need no escaping in a URL.
    if (!/^[\w.-]+(?:\/[\w.-]+)+$/.test(name) || name.split('/').includes('..'))
      throw new Error(`${file}: invalid asset reference asset:${name}`);
    const source = path.join(root, 'assets', name);
    if (!existsSync(source)) throw new Error(`${file}: asset not found: ${name}`);
    const bytes = readFileSync(source);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 20);
    const url = `/editorial-assets/${hash}-${path.basename(source)}`;
    assets.set(url, { file: source, url, ...imageSize(bytes) });
    return url;
  };
}
/**
 * Registers every asset the article uses and resolves those of its frontmatter. The body keeps its
 * references: `remarkAssetReferences` resolves them when it is compiled. Only loaded articles are
 * registered, so files used only by drafts never reach a production build.
 */
export function resolveContentAssets(
  entry: ContentEntry,
  root: string,
  assets: Map<string, ContentAsset>,
): ContentEntry {
  const resolve = assetResolver(entry.file, root, assets);
  const processor = createProcessor({ remarkPlugins: [remarkGfm] });
  remarkAssetReferences(resolve)(processor.parse(entry.body));
  const resolveImage = <Image extends OgImage>(image: Image): Image => {
    const src = assetUrl(image.src, resolve);
    const asset = assets.get(src);
    // Explicit dimensions in the frontmatter win over the ones read from the file.
    return {
      ...image,
      src,
      width: image.width ?? asset?.width,
      height: image.height ?? asset?.height,
    };
  };
  const { cover, ogImage } = entry.article;
  return {
    ...entry,
    article: {
      ...entry.article,
      cover: cover && resolveImage(cover),
      ogImage: ogImage && resolveImage(ogImage),
    },
  };
}
