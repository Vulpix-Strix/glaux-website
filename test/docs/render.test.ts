import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

import { getMDXComponents } from '@/components/docs/mdx';
import { syncDocs } from '@/lib/glaux/sync';

import { fixtures, tempDir, writeTree } from '../support/files.ts';
import { render } from '../support/render.ts';

const out = path.join(tempDir(), 'dev');
syncDocs(fixtures, out);

test('plain Markdown keeps its tables, code blocks, nested headings and images', async () => {
  const html = await render(out, 'guide/index');
  expect(html).toMatch(/<th[^>]*>Name<\/th>/);
  expect(html.match(/<pre/g)).toHaveLength(2);
  expect(html).toMatch(/<h3 id="nested-heading"/);
  expect(html).toMatch(/<img[^>]*alt="Alt text for the logo"/);
  expect(html).toMatch(/<img[^>]*alt="A local dot"/);
});

const tokenColor = (html: string, token: string) =>
  new RegExp(`--shiki-light:(#[0-9A-Fa-f]{6})[^"]*"[^>]*>${token}</span>`).exec(html)?.[1];

test('Luau keywords are colored and punctuation keeps the text color', async () => {
  const html = await render(withBlocks('```luau\nlocal t = print(a)\n```'), 'a');
  const text = tokenColor(html, 'a');
  expect(text).toBeTruthy();
  expect(tokenColor(html, 'local')).not.toBe(text);
  expect(tokenColor(html, '\\(')).toBe(text);
});

test('code notations mark their lines, and an unknown language stays readable', async () => {
  const html = await render(
    withBlocks(
      '```luau\nlocal a = 1 -- [!code highlight]\nlocal b = 2 -- [!code ++]\n```\n\n```nope\nplain words\n```',
    ),
    'a',
  );
  expect(html).toContain('class="line highlighted"');
  expect(html).toContain('class="line diff add"');
  expect(html).not.toContain('[!code');
  expect(html).toContain('plain words');
});

test('all five GFM alerts become callouts and no marker text is left', async () => {
  const html = await render(out, 'guide/index');
  for (const text of ['A note.', 'A tip.', 'Something important.', 'A warning.', 'Be careful.']) {
    expect(html.includes(text), text).toBeTruthy();
  }
  for (const title of ['Note', 'Tip', 'Important', 'Warning', 'Caution']) {
    expect(html, title).toMatch(new RegExp(`>${title}<`));
  }
  expect(html).not.toMatch(/\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/);
  expect(html.match(/<blockquote/g)?.length).toBe(1);
});

test('each alert is tagged with its kind', async () => {
  const html = await render(out, 'guide/index', 'en', getMDXComponents());
  for (const kind of ['note', 'tip', 'important', 'warning', 'caution'])
    expect(html).toContain(`data-kind="${kind}"`);
});

test('links are rewritten in the rendered page', async () => {
  const html = await render(out, 'guide/index');
  expect(html).toMatch(/href="\/en\/docs\/dev\/api\/thing"/);
  expect(html).toMatch(/href="\/en\/docs\/dev\/api\/thing#parameters"/);
  expect(html).toMatch(/href="#nested-heading"/);
  expect(html).toMatch(/href="https:\/\/example\.com\/docs"/);
  expect(html).toMatch(/href="mailto:hi@example\.com"/);
  expect(html).not.toMatch(/glaux:\/\//);
});

test('a broken glaux:// link fails the compilation of the page, even when the sync step missed it', async () => {
  const dir = withBlocks('```luau\nlocal x = 1\n```');
  const page = path.join(dir, 'en/a.md');
  const original = readFileSync(page, 'utf8');

  writeFileSync(page, original + '\nSee [x](glaux://api/missing).\n');
  await expect(render(dir, 'a')).rejects.toThrow(/no page with id api\/missing/);

  writeFileSync(page, original + '\nSee [x](glaux://a#nope).\n');
  await expect(render(dir, 'a')).rejects.toThrow(/no heading with anchor #nope/);

  writeFileSync(page, original + '\n## Added later\n');
  await expect(render(dir, 'a')).rejects.toThrow(
    /do not match the anchors recorded by the sync step/,
  );
});

function withBlocks(markdown: string): string {
  const src = tempDir();
  writeTree(src, { 'en/a.md': `# A\n\nText.\n\n${markdown}\n` });
  const dir = tempDir();
  syncDocs(src, dir);
  return dir;
}
