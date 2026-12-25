/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { cloudflare } from '@cloudflare/vite-plugin';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { fumadocsMdx } from 'fumadocs-mdx/vite';
import { defineConfig, type Plugin } from 'vite';

import { paraglideOptions } from './paraglide.config.ts';
import { loadContent } from './src/lib/editorial/content.ts';
import { articleUrl, sections } from './src/lib/editorial/model.ts';
import { editorialPlugin } from './src/lib/editorial/vite.ts';
import { docUrl } from './src/lib/glaux/links.ts';
import { syncedPages } from './src/lib/glaux/versions.ts';
import { isPublishedLanguage } from './src/lib/i18n.ts';
import { ogImages } from './src/lib/og/vite.ts';
import { sitemap } from './src/lib/sitemap.ts';

// Vite refuses to import files of `public/`, which is where `pnpm glaux:sync` writes the credits
// the site serves. This exposes the small editorial one to pages as a module, so it can be rendered
// on the server, without keeping a second copy.
const creditsEditorial = (): Plugin => {
  const id = 'virtual:credits-editorial';
  const file = path.resolve(import.meta.dirname, 'public/credits/editorial.json');
  return {
    name: 'credits-editorial',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(resolved) {
      if (resolved !== `\0${id}`) return;
      this.addWatchFile(file);
      return `export default ${readFileSync(file, 'utf8')};`;
    },
  };
};

// Every page of every version of the documentation.
const docsPaths = () =>
  syncedPages(path.resolve('content/glaux'))
    .filter((page) => isPublishedLanguage(page.lang))
    .map((page) => docUrl(page.lang, page.version, page.id));

// Any other documentation URL, such as one without a version or a version root, only redirects.
// A prerendered copy would be served instead of the redirect, so those are left to the Worker.
const isDocsRedirect = (pagePath: string, pages: Set<string>) =>
  pagePath.split('/')[2] === 'docs' && !pages.has(pagePath);

// Vitest reuses this file. The Cloudflare and TanStack Start plugins only make sense for the
// application build, where they own the environments and prerendering, so tests skip them.
export default defineConfig(({ mode }) => {
  const docsPages = mode === 'test' ? [] : docsPaths();
  const docsPageSet = new Set(docsPages);
  return {
    server: {
      port: 3000,
    },
    plugins: [
      paraglideVitePlugin(paraglideOptions),
      creditsEditorial(),
      editorialPlugin(),
      ogImages(),
      sitemap(),
      fumadocsMdx(),
      tailwindcss(),
      ...(mode === 'test'
        ? []
        : [
            cloudflare(),
            tanstackStart({
              pages: [
                ...['en', 'es'].flatMap((lang) =>
                  sections.map((section) => ({ path: `/${lang}/${section}` })),
                ),
                ...loadContent(path.resolve('content/editorial'), false).map(({ article }) => ({
                  path: articleUrl(article),
                })),
                // Links without a version only redirect, so the crawler would not find older versions by itself.
                ...docsPages.map((page) => ({ path: page })),
              ],
              prerender: {
                enabled: true,
                filter: (page) =>
                  !page.path.includes('?') &&
                  !page.path.endsWith('/rss.xml') &&
                  !isDocsRedirect(page.path, docsPageSet),
              },
            }),
          ]),
      react(),
    ],
    environments: {
      ssr: {
        optimizeDeps: {
          // fumadocs-mdx adds this import while transforming the first MDX page, so the optimizer would
          // find it mid-request, rebuild and reload, leaving two React instances and stale chunks.
          include: ['fumadocs-mdx/runtime/macro'],
        },
      },
    },
    test: {
      globalSetup: 'test/support/temp.ts',
      // The image viewer of fumadocs-ui imports CSS, which only Vite can load.
      server: { deps: { inline: [/fumadocs-ui/] } },
    },
    resolve: {
      tsconfigPaths: true,
      alias: {
        tslib: 'tslib/tslib.es6.js',
      },
    },
  };
});
