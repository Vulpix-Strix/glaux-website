import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { afterAll, beforeAll, expect, test } from 'vitest';

import { DEVELOPMENT } from '@/lib/glaux/catalog';
import { discoverVersions, listReleases, syncVersions } from '@/lib/glaux/versions';
import { m } from '@/paraglide/messages';

import { fixtures, root, tempDir, writeTree } from '../support/files.ts';
import { gitRepository, github, release } from '../support/git.ts';
import { startWorker, type LocalWorker } from './serve.ts';

const credits = ['editorial.json', 'glaux.json', 'glaux-texts.json'].map(
  (name) => `public/credits/${name}`,
);

// Distinct bytes for each version's image, larger than what Vite inlines, so each is a served asset.
// Data after IEND is ignored by every PNG reader.
const image = (name: string) =>
  Buffer.concat([
    readFileSync(path.join(fixtures, 'assets/dot.png')),
    Buffer.alloc(8192),
    Buffer.from(name),
  ]);

function glaux() {
  const { repo, git, commit } = gitRepository();
  const guide = (word: string, extra = '') =>
    `# Glaux guide\n\nThe ${word} revision of the guide.\n\nStart with [getting started](glaux://guide/getting-started#first-steps).\n${extra}`;
  const gettingStarted = (word: string) =>
    `# Getting started\n\nGetting started, ${word} edition.\n\n## First steps\n\n![Logo](../../assets/logo.png "The logo")\n`;
  const commits = {
    v010: commit('v0.1.0', {
      'docs/en/guide/index.md': guide(
        'alphaword',
        '\nSee [the removed page](glaux://guide/removed).\n',
      ),
      'docs/en/guide/getting-started.md': gettingStarted('alphaword'),
      'docs/en/guide/removed.md': '# Removed later\n\nOnly in v0.1.0.\n',
      'docs/assets/logo.png': image('v0.1.0'),
    }),
    v020: '',
    dev: '',
  };
  git('tag', 'v0.1.0');
  git('rm', '--quiet', 'docs/en/guide/removed.md');
  commits.v020 = commit('v0.2.0', {
    'docs/en/guide/index.md': guide('betaword'),
    'docs/en/guide/getting-started.md': gettingStarted('betaword'),
    'docs/en/guide/new.md': '# New in 0.2\n\nAdded in v0.2.0.\n',
    'docs/assets/logo.png': image('v0.2.0'),
  });
  git('tag', 'v0.2.0');
  commits.dev = commit('main', {
    'docs/en/guide/index.md': guide('devword'),
    'docs/en/guide/getting-started.md': gettingStarted('devword'),
    'docs/en/guide/only-on-main.md': '# Only on main\n\nNot released yet.\n',
    'docs/assets/logo.png': image('dev'),
  });
  return { repo, commits };
}

/** Adds the only article that is certain to be published, with an asset of its own. */
function addArticle(dir: string) {
  writeTree(path.join(dir, 'content/editorial'), {
    'en/news/fixture-article.mdx':
      '---\nid: fixture-article\ntitle: Fixture article\ndescription: Build test\nstatus: published\ndate: 2026-01-01\ncategories: [announcements]\n---\n\nThe zebraword paragraph.\n\n![Fixture](asset:fixture-article/shot.png)\n',
    'assets/fixture-article/shot.png': image('article'),
  });
}

/** A copy of this checkout, with its dependencies linked, to build without touching its output. */
function copyProject(dir: string) {
  const files = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { cwd: root, encoding: 'utf8' },
  )
    .split('\0')
    .filter((file) => file && existsSync(path.join(root, file)));
  for (const file of [...files, ...credits]) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    copyFileSync(path.join(root, file), path.join(dir, file));
  }
  symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
}

let project: string;
let worker: LocalWorker;
let commits: ReturnType<typeof glaux>['commits'];

beforeAll(async () => {
  const missing = credits.filter((file) => !existsSync(path.join(root, file)));
  if (missing.length) throw new Error(`${missing.join(', ')} not found; run pnpm build first`);
  project = path.join(tempDir(), 'site');
  copyProject(project);
  addArticle(project);
  const fixture = glaux();
  ({ commits } = fixture);
  const releases = [
    release('v0.1.0', '2026-01-01T00:00:00Z'),
    release('v0.2.0', '2026-02-01T00:00:00Z'),
  ];
  const catalog = discoverVersions(
    fixture.repo,
    await listReleases(
      'https://github.com/example/glaux.git',
      undefined,
      github(releases).fetchImpl,
    ),
  );
  const content = path.join(project, 'content/glaux');
  syncVersions(catalog, path.join(tempDir(), 'cache'), content);
  // The versions were fetched from a local repository; the site links to the one on GitHub.
  writeFileSync(
    path.join(content, 'versions.json'),
    JSON.stringify({ ...catalog, repository: 'https://github.com/example/glaux.git' }),
  );
  // A separate process, because the build depends on its working directory and on NODE_ENV.
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], {
    cwd: project,
    stdio: 'pipe',
  });
  worker = await startWorker(project);
}, 600_000);

afterAll(async () => {
  await worker?.stop();
  if (project) rmSync(path.dirname(project), { recursive: true, force: true });
});

const html = async (pathname: string) => (await worker.request(pathname)).text();
const location = async (pathname: string) =>
  new URL((await worker.request(pathname, 307)).headers.get('location')!, worker.origin).pathname;
const linkedVersions = (page: string) =>
  new Set([...page.matchAll(/href="\/en\/docs\/([^"/#]*)/g)].map((match) => match[1]));

test('URLs without a version, stable and version roots redirect once to the recommended release', async () => {
  expect(await location('/en/docs/guide/getting-started')).toBe(
    '/en/docs/v0.2.0/guide/getting-started',
  );
  expect(await location('/en/docs/stable/guide/new')).toBe('/en/docs/v0.2.0/guide/new');
  expect(await location('/en/docs')).toBe('/en/docs/v0.2.0/guide');
  expect(await location('/en/docs/v0.1.0')).toBe('/en/docs/v0.1.0/guide');
  expect(await location('/en/docs/guide.md')).toBe('/en/docs/v0.2.0/guide.md');
  for (const version of ['v0.2.0', 'v0.1.0', DEVELOPMENT])
    expect(await worker.status(`/en/docs/${version}/guide`), version).toBe(200);
});

test('pages that only some versions have exist only there', async () => {
  for (const pathname of [
    '/en/docs/v0.1.0/guide/removed',
    `/en/docs/${DEVELOPMENT}/guide/only-on-main`,
    '/en/docs/v0.2.0/guide/new',
  ])
    expect(await worker.status(pathname), pathname).toBe(200);
  for (const pathname of [
    '/en/docs/v0.2.0/guide/removed',
    '/en/docs/guide/removed',
    '/en/docs/stable/guide/only-on-main',
    '/en/docs/v0.1.0/guide/new',
    '/en/docs/v9.9.9/guide',
    '/en/docs/v0.2.0/guide/removed.md',
  ])
    expect(await worker.status(pathname), pathname).toBe(404);
});

test('each version has its own navigation, links and images', async () => {
  const pages = {
    'v0.1.0': await html('/en/docs/v0.1.0/guide'),
    'v0.2.0': await html('/en/docs/v0.2.0/guide'),
    [DEVELOPMENT]: await html(`/en/docs/${DEVELOPMENT}/guide`),
  };
  for (const [version, page] of Object.entries(pages)) {
    expect(linkedVersions(page), version).toStrictEqual(new Set([version]));
    expect(page).toContain(`href="/en/docs/${version}/guide/getting-started#first-steps"`);
  }
  expect(pages['v0.1.0']).toContain('href="/en/docs/v0.1.0/guide/removed"');
  expect(pages['v0.2.0']).not.toContain('/guide/removed"');
  expect(pages[DEVELOPMENT]).toContain(`href="/en/docs/${DEVELOPMENT}/guide/only-on-main"`);
  expect(pages['v0.2.0']).not.toContain('only-on-main');

  const images = new Map<string, string>();
  for (const version of ['v0.1.0', 'v0.2.0', DEVELOPMENT]) {
    const page = await html(`/en/docs/${version}/guide/getting-started`);
    const src = /<img[^>]*alt="Logo"[^>]*src="([^"]+)"|<img[^>]*src="([^"]+)"[^>]*alt="Logo"/.exec(
      page,
    );
    const url = src?.[1] ?? src?.[2];
    expect(url, version).toBeDefined();
    expect(url).toMatch(/^\/assets\//);
    const bytes = Buffer.from(await (await worker.request(url!)).arrayBuffer());
    expect(bytes.subarray(-version.length).toString(), `${version} serves its own image`).toBe(
      version,
    );
    images.set(version, url!);
    // The image is alone in its paragraph, so it is a figure, twice the size of the file.
    expect(page).toMatch(
      /<figure[^>]*><img[^>]*width="2" height="2"[^>]*\/?><figcaption>The logo<\/figcaption><\/figure>/,
    );
  }
  expect(new Set(images.values()).size).toBe(3);
});

test('search returns only the version it is asked for, and the recommended one by default', async () => {
  const search = async (query: string): Promise<{ url: string }[]> =>
    (await worker.request(`/api/search?query=${query}&locale=en`)).json();
  const hits = async (word: string, version: string) => search(`${word}&tag=${version}`);
  expect((await hits('alphaword', 'v0.1.0')).length).toBeGreaterThan(0);
  expect(await hits('alphaword', 'v0.2.0')).toStrictEqual([]);
  expect(await hits('devword', 'v0.1.0')).toStrictEqual([]);
  for (const version of ['v0.1.0', 'v0.2.0', DEVELOPMENT]) {
    for (const hit of await hits('guide', version))
      expect(hit.url.startsWith(`/en/docs/${version}/`), hit.url).toBe(true);
  }
  expect((await search('betaword')).length).toBeGreaterThan(0);
  expect(await search('alphaword')).toStrictEqual([]);
  await worker.request('/api/search?query=guide&locale=en&tag=v9.9.9', 400);
});

test('search in a language without documentation uses the default one, in the same version', async () => {
  const search = async (locale: string): Promise<{ url: string }[]> =>
    (await worker.request(`/api/search?query=alphaword&tag=v0.1.0&locale=${locale}`)).json();
  const spanish = await search('es');
  expect(spanish.length).toBeGreaterThan(0);
  expect(spanish).toStrictEqual(await search('en'));
});

test('the version selector keeps the page and the language, else opens the start of the version', async () => {
  const removed = await html('/en/docs/v0.1.0/guide/removed');
  const options = [...removed.matchAll(/<option value="([^"]+)"[^>]*>(.*?)<\/option>/g)];
  expect(options.map((option) => option[1])).toStrictEqual(['v0.2.0', 'v0.1.0', DEVELOPMENT]);
  expect(options.filter((option) => option[2].includes(m.docs_version_recommended()))).toHaveLength(
    1,
  );
  expect(options[0][2]).toContain(m.docs_version_recommended());
  // The loader data names where each version goes from this page.
  expect(removed).toContain('/en/docs/v0.2.0/guide"');
  expect(removed).toContain('/en/docs/v0.1.0/guide/removed"');
  const started = await html('/en/docs/v0.1.0/guide/getting-started');
  for (const version of ['v0.2.0', DEVELOPMENT])
    expect(started).toContain(`/en/docs/${version}/guide/getting-started"`);
});

test('Markdown, metadata, sitemap and source links follow the version', async () => {
  expect(await (await worker.request('/en/docs/v0.1.0/guide.md')).text()).toMatch(/alphaword/);
  expect(await (await worker.request(`/en/docs/${DEVELOPMENT}/guide.md`)).text()).toMatch(
    /devword/,
  );

  const old = await html('/en/docs/v0.1.0/guide');
  expect(old).toContain('rel="canonical" href="https://glauxconsole.dev/en/docs/v0.1.0/guide"');
  expect(old).toContain('content="https://glauxconsole.dev/og/en/docs/v0.1.0/guide.png"');
  await worker.request('/og/en/docs/v0.1.0/guide.png');
  expect(old).toContain(
    `https://github.com/example/glaux/blob/${commits.v010}/docs/en/guide/index.md`,
  );
  expect(old).not.toContain(m.docs_notice_development());

  const development = await html(`/en/docs/${DEVELOPMENT}/guide`);
  expect(development).toContain(
    'https://github.com/example/glaux/blob/main/docs/en/guide/index.md',
  );
  expect(development).toContain(m.docs_notice_development());

  const sitemap = await (await worker.request('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://glauxconsole.dev/en/docs/v0.2.0/guide</loc>');
  expect(sitemap).toContain('<loc>https://glauxconsole.dev/en/docs/v0.2.0/guide/new</loc>');
  expect(sitemap).not.toMatch(/docs\/(v0\.1\.0|dev|stable)\/|docs\/guide/);

  const llms = await (await worker.request('/llms.txt')).text();
  expect(llms).toContain('/en/docs/v0.2.0/guide');
  expect(llms).not.toMatch(/\/en\/docs\/(v0\.1\.0|dev)\//);
});

test('a published article is served, listed, searchable and in the feed of its language', async () => {
  const url = '/en/news/fixture-article';
  const page = await html(url);
  expect(page).toMatch(/id="article-body"/);
  expect(page).toContain('zebraword');
  expect(page).toContain('property="og:type" content="article"');
  expect(page).toContain(`rel="canonical" href="https://glauxconsole.dev${url}"`);
  const asset = /src="(\/editorial-assets\/[^"]+-shot\.png)"/.exec(page)?.[1];
  expect(asset).toBeDefined();
  expect(await worker.status(asset!)).toBe(200);
  expect(await worker.status('/og/en/news/fixture-article.png')).toBe(200);

  const link = `href="${url}"`;
  expect(await html('/en/news')).toContain(link);
  expect(await html('/en/news?q=zebraword')).toContain(link);
  expect(await html('/en/news?q=nothing-matches-this')).not.toContain(link);
  expect(await html('/es/news')).not.toContain(link);
  expect(await html('/en/news/rss.xml')).toContain(`https://glauxconsole.dev${url}`);
});
