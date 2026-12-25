import path from 'node:path';

import { build } from 'vite';
import { assert, expect, test } from 'vitest';

import { editorialPlugin } from '@/lib/editorial/vite';

import { root, tempDir, writeTree } from '../support/files.ts';
import { png } from '../support/png.ts';

async function compiled(contentDir: string) {
  const workspace = writeTree(tempDir(), {
    'entry.ts': "export { articles, articleModules } from 'virtual:editorial';\n",
  });
  const result = await build({
    root,
    configFile: false,
    plugins: [editorialPlugin(contentDir)],
    logLevel: 'silent',
    build: {
      ssr: path.join(workspace, 'entry.ts'),
      write: false,
      emitAssets: true,
      target: 'esnext',
      minify: false,
    },
  });
  assert(!Array.isArray(result) && 'output' in result);
  return result.output;
}

const article = (body: string, status = 'published\ndate: 2000-01-01') =>
  `---\nid: fixture\ntitle: Images\ndescription: Build test\nstatus: ${status}\ncategories: [announcements]\n---\n\n${body}\n`;

test('Markdown images and ArticleFigure resolve local assets and get their size automatically', async () => {
  const output = await compiled(
    writeTree(tempDir(), {
      'en/blog/images.mdx': article(
        [
          '![Shell](asset:fixture/shell.png)',
          '<ArticleFigure src="asset:fixture/shell.png" alt="Auto" />',
          '<ArticleFigure src="asset:fixture/shell.png" alt="Explicit" width={100} height={50} caption="Kept" />',
        ].join('\n\n'),
      ),
      'assets/fixture/shell.png': png(320, 240),
    }),
  );
  const code = output.map((item) => (item.type === 'chunk' ? item.code : '')).join('\n');
  expect(code).toMatch(/src: "\/editorial-assets\/[a-f0-9]+-shell\.png"/);
  expect(code.match(/width: "?320"?/g)?.length).toBe(2);
  expect(code.match(/height: "?240"?/g)?.length).toBe(2);
  expect(code).toMatch(/width: 100/);
  expect(code).toMatch(/caption: "Kept"/);
  expect(output.filter((item) => item.type === 'asset').length).toBe(1);
});

test('the production MDX pipeline compiles published articles and emits only their assets', async () => {
  const dir = writeTree(tempDir(), {
    'en/news/public.mdx':
      '---\nid: fixture\ntitle: Public fixture\ndescription: Build test\nstatus: published\ndate: 2000-01-01\ncategories: [announcements]\n---\n\n## Public heading\n\n![Test](asset:fixture/public.png)\n\n<Metric label="Test" value={2} />\n',
    'en/blog/private.mdx':
      '---\nid: private\ntitle: PRIVATE_CONTENT_SENTINEL\ndescription: Not public\nstatus: draft\ncategories: [devlog]\n---\n\n![Private](asset:private/private.png)\n',
    'assets/fixture/public.png': 'PUBLIC_RESOURCE_SENTINEL',
    'assets/private/private.png': 'PRIVATE_RESOURCE_SENTINEL',
  });
  const result = await compiled(dir);
  const output = result
    .map((item) => (item.type === 'chunk' ? item.code : String(item.source)))
    .join('\n');
  expect(output).toMatch(/Public fixture/);
  expect(output).toMatch(/public-heading/);
  expect(output).toMatch(/PUBLIC_RESOURCE_SENTINEL/);
  expect(output).not.toMatch(
    /PRIVATE_CONTENT_SENTINEL|PRIVATE_RESOURCE_SENTINEL|private\.png|private\.mdx/,
  );
  const assets = result.filter((item) => item.type === 'asset');
  expect(assets.length).toBe(1);
  expect(assets[0].fileName).toMatch(/^editorial-assets\/[a-f0-9]+-public.png$/);
});

test('asset references resolve in URLs and values, never in text or code', async () => {
  // None of these files exist, so resolving any mention would fail the build.
  const mentions = [
    'Write asset:fixture/prose.png to use a file.',
    'Inline `asset:fixture/inline.png` code.',
    '```md\n![Shell](asset:fixture/fenced.png)\n```',
    '<ArticleFigure src="asset:fixture/shell.png" alt="The asset:fixture/alt.png syntax" />',
    '<ArticleFigure src="asset:fixture/shell.png" alt="asset:fixture/alt-only.png" />',
    "<ArticleGallery title=\"asset:fixture/gallery.png\" images={[{ src: 'asset:fixture/shell.png', alt: 'asset:fixture/nested-alt.png', caption: 'asset:fixture/my caption.png' }]} />",
  ];
  const references = [
    '[Download](asset:fixture/shell.png#top)',
    '![Reference][shell]\n\n[shell]: asset:fixture/shell.png',
    '| Table |\n| --- |\n| ![Cell](asset:fixture/shell.png) |',
    "<ImageGallery images={[{ src: 'asset:fixture/shell.png', alt: 'Expression' }]} />",
    '<AnimatedClip poster={`asset:fixture/shell.png?v=3#t=4`} />',
    '<video><source src="asset:fixture/shell.png?v=1#t=2" /></video>',
    '<EventCard extra={<img src="asset:fixture/shell.png" alt={\'asset:fixture/jsx-alt.png\'} />} />',
  ];
  const output = await compiled(
    writeTree(tempDir(), {
      'en/blog/mentions.mdx':
        '---\nid: fixture\ntitle: The asset:fixture/title.png syntax\ndescription: asset:fixture/description.png\nstatus: published\ndate: 2000-01-01\ncategories: [announcements]\ncover:\n  src: asset:fixture/shell.png\n  alt: Cover\n---\n\n' +
        [...mentions, ...references].join('\n\n'),
      'assets/fixture/shell.png': png(320, 240),
    }),
  );
  const code = output.map((item) => (item.type === 'chunk' ? item.code : '')).join('\n');
  const literal = ['title', 'description', 'prose', 'inline', 'alt', 'alt-only', 'gallery'];
  for (const name of [...literal, 'nested-alt', 'jsx-alt', 'my caption'])
    expect(code).toContain(`asset:fixture/${name}.png`);
  expect(code).toMatch(/-shell\.png\?v=1#t=2/);
  expect(code).toMatch(/-shell\.png\?v=3#t=4/);
  expect(code).not.toContain('asset:fixture/shell.png');
  expect(code).toMatch(/\/editorial-assets\/[a-f0-9]+-shell\.png#top/);
  expect(output.filter((item) => item.type === 'asset').length).toBe(1);
});
