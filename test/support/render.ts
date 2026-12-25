import { readFileSync } from 'node:fs';
import path from 'node:path';

import { evaluate } from '@mdx-js/mdx';
import { applyMdxPreset } from 'fumadocs-mdx/config';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import { renderToStaticMarkup } from 'react-dom/server';
import * as runtime from 'react/jsx-runtime';

import { glauxMdxOptions } from '@/lib/glaux/mdx-options';

/**
 * Compiles a page of a synced version with the options the site uses, and renders it with
 * Fumadocs' components. `versionDir` is the output of `syncDocs`, read as one version of its parent.
 */
export async function render(
  versionDir: string,
  id: string,
  lang = 'en',
  components: MDXComponents = defaultMdxComponents,
) {
  const options = await applyMdxPreset({
    ...glauxMdxOptions(path.dirname(versionDir)),
    // `evaluate` has no bundler to import the images, so they keep their URL.
    remarkImageOptions: { external: false, useImport: false },
  })();
  const file = path.join(versionDir, lang, `${id}.md`);
  const { default: Content } = await evaluate(
    // The loader that compiles the site's pages has taken the frontmatter off by now.
    { path: file, value: readFileSync(file, 'utf8').replace(/^---\n[^]*?\n---\n/, '') },
    { ...runtime, ...options, format: 'md' } as never,
  );
  return renderToStaticMarkup(Content({ components }));
}
