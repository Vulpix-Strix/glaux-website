import type { Theme } from '@pierre/highlights';
import githubDark from '@pierre/highlights/themes/github-dark';
import githubLight from '@pierre/highlights/themes/github-light';
import type { RehypeCodeOptions } from 'fumadocs-core/mdx-plugins/rehype-code';
import type { DefaultMDXOptions } from 'fumadocs-mdx/config';

import { remarkGithubAlerts } from './remark-github-alerts.ts';
import { remarkGlauxAnchors } from './remark-glaux-anchors.ts';
import { remarkGlauxFigures } from './remark-glaux-figures.ts';
import { remarkGlauxLinks } from './remark-glaux-links.ts';

/** GitHub's Highlights themes color brackets and delimiters, which makes short calls noisy. */
function withPlainPunctuation(theme: Theme): Theme {
  const text = { color: theme.style['editor.foreground'] };
  const syntax = {
    ...theme.style.syntax,
    'punctuation.bracket': text,
    'punctuation.delimiter': text,
  };
  return { ...theme, style: { ...theme.style, syntax } };
}

/** Code highlighting shared by the imported manual and local editorial MDX. */
export const glauxCodeOptions: RehypeCodeOptions = {
  themes: {
    light: withPlainPunctuation(githubLight),
    dark: withPlainPunctuation(githubDark),
  },
  // A Glaux release may use a language Highlights lacks. Show it as plain text.
  fallbackLanguage: 'text',
};

/**
 * MDX options for the Glaux pages below `contentDir`, which holds one directory per version.
 * Fumadocs adds its own plugins (GFM, headings, code) around these.
 */
export function glauxMdxOptions(contentDir: string): DefaultMDXOptions {
  return {
    rehypeCodeOptions: glauxCodeOptions,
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
