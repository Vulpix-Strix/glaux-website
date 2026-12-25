import { bindings, defineConfig } from 'cf/config';

import * as entrypoint from './src/server.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'glaux-website',
    entrypoint,
    compatibilityDate: '2026-10-28',
    // Paraglide isolates the locale of concurrent requests with AsyncLocalStorage.
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      htmlHandling: 'drop-trailing-slash',
      // The routes where `server.ts` chooses between a static file, SSR or a redirect. Keep both
      // in step.
      runWorkerFirst: [
        '/',
        '/en/docs',
        '/en/docs/*',
        '/en/news',
        '/es/news',
        '/en/blog',
        '/es/blog',
      ],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  },
});
