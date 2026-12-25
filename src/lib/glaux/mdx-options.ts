import { createShikiHighlighter } from 'fumadocs-core/highlight/shiki';
import { rehypeCodeFromHighlighter } from 'fumadocs-core/mdx-plugins/rehype-code.core';
import type { DefaultMDXOptions } from 'fumadocs-mdx/config';
import { createHighlighter, type ShikiTransformer } from 'shiki';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { Pluggable } from 'unified';

import { remarkGithubAlerts } from './remark-github-alerts.ts';
import { remarkGlauxAnchors } from './remark-glaux-anchors.ts';
import { remarkGlauxFigures } from './remark-glaux-figures.ts';
import { remarkGlauxLinks } from './remark-glaux-links.ts';

// Fumadocs highlights with Highlights by default, which cannot load a TextMate grammar.
const highlighter = createShikiHighlighter(
  () =>
    createHighlighter({
      themes: [],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    }),
  { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
);

/**
 * Syntax highlighting shared by the imported manual and local editorial MDX. It replaces the
 * plugin of the Fumadocs preset, which `rehypeCodeOptions: false` turns off.
 */
export const glauxCodePlugin: Pluggable = [
  rehypeCodeFromHighlighter,
  ({ transformers }: { transformers: ShikiTransformer[] }) =>
    highlighter.override({ transformers }),
];

/**
 * MDX options for the Glaux pages below `contentDir`, which holds one directory per version.
 * Fumadocs adds its own plugins (GFM, headings, code) around these.
 */
export function glauxMdxOptions(contentDir: string): DefaultMDXOptions {
  return {
    rehypeCodeOptions: false,
    rehypePlugins: [glauxCodePlugin],
    // Glaux images are local files; never fetch a remote one to measure it during a build.
    remarkImageOptions: { external: false },
    remarkPlugins: [
      // Runs after Fumadocs' heading plugin and replaces the ids it derived; its table of
      // contents and the search index are built later and read the final ids.
      [remarkGlauxAnchors, { contentDir }],
      remarkGithubAlerts,
      remarkGlauxFigures,
      [remarkGlauxLinks, { contentDir }],
    ],
  };
}
