import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { CodeBlock } from '@/components/landing/primitives';

const render = (code: string, terminal = false) =>
  renderToStaticMarkup(createElement(CodeBlock, { code, label: 'Code', terminal }));

test('Luau is highlighted, and terminal commands stay plain', () => {
  expect(render('cls(0) -- clear')).toContain('<span class="gx-syn-comment">-- clear</span>');
  const terminal = render('$ mise run sync-examples -- loot-rain', true);
  expect(terminal).toContain('$ mise run sync-examples -- loot-rain');
  expect(terminal).not.toContain('gx-syn-');
});
