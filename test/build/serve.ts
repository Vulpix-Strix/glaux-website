import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';

import { cloudflare } from '@cloudflare/vite-plugin';
import { preview } from 'vite';

export type LocalWorker = Awaited<ReturnType<typeof startWorker>>;

/** Serves the Worker that `pnpm build` wrote below `root`, in the Workers runtime. */
export async function startWorker(root: string) {
  assert.ok(
    existsSync(path.join(root, '.cloudflare/output/v1/config.json')),
    'run pnpm build first',
  );
  const server = await preview({
    root,
    // The build is complete, so only the plugin that serves it is needed.
    configFile: false,
    logLevel: 'warn',
    // Test files run in parallel and would compete for the inspector port.
    plugins: [cloudflare({ inspectorPort: false })],
    preview: { host: '127.0.0.1', port: 0 },
  });
  const { origin } = new URL(server.resolvedUrls!.local[0]);

  /** Fetches `pathname` without following redirects and asserts its status. */
  async function request(pathname: string, status = 200, init?: RequestInit) {
    const response = await fetch(`${origin}${pathname}`, {
      ...init,
      headers: { Accept: 'text/html', ...Object.fromEntries(new Headers(init?.headers)) },
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(
      response.status,
      status,
      `${pathname} (${response.headers.get('location')}): ${(await response.clone().text()).slice(0, 500)}`,
    );
    return response;
  }

  /** The status of `pathname`, without following redirects. */
  const status = async (pathname: string) =>
    (await fetch(`${origin}${pathname}`, { redirect: 'manual' })).status;

  return { origin, request, status, stop: () => server.close() };
}
