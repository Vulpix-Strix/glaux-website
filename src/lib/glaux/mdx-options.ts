import { readFileSync } from 'node:fs';
import path from 'node:path';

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

/**
 * The Rhai TextMate grammar of the rhaiscript organization (vscode-rhai, MPL-2.0), unchanged.
 * Shiki bundles Luau but not Rhai. See `grammars/README.md`.
 */
const rhaiGrammar = JSON.parse(
  readFileSync(path.join(import.meta.dirname, 'grammars/rhai.tmLanguage.json'), 'utf8'),
);

// Fumadocs highlights with Highlights by default, which cannot load a TextMate grammar.
const highlighter = createShikiHighlighter(
  () =>
    createHighlighter({
      themes: [],
      langs: [{ ...rhaiGrammar, name: 'rhai' }],
      engine: createJavaScriptRegexEngine(),
    }),
  { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
);

/** The page tells Luau and Rhai samples apart by this attribute. */
const languageAttribute: ShikiTransformer = {
  pre(node) {
    node.properties['data-language'] = this.options.lang;
  },
};

/**
 * Syntax highlighting shared by the imported manual and local editorial MDX. It replaces the
 * plugin of the Fumadocs preset, which `rehypeCodeOptions: false` turns off.
 */
export const glauxCodePlugin: Pluggable = [
  rehypeCodeFromHighlighter,
  ({ transformers }: { transformers: ShikiTransformer[] }) =>
    highlighter.override({ transformers: [...transformers, languageAttribute] }),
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
