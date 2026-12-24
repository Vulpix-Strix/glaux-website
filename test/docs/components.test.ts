import { Lightbox } from 'fumadocs-ui/components/image-zoom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { getMDXComponents } from '@/components/docs/mdx';
import { ScriptLanguageFold, ScriptLanguageToggle } from '@/components/docs/script-language';

test('GFM alerts keep their kind and take the title from the message catalog', () => {
  const { Callout } = getMDXComponents();
  const html = renderToStaticMarkup(
    createElement(Callout, { title: 'Warning', type: 'warning' }, 'Careful.'),
  );
  expect(html).toContain('data-kind="warning"');
  expect(html).toContain('>Warning<');
});

test('Rhai is not offered, so the toggle is hidden and Rhai samples stay folded', () => {
  expect(renderToStaticMarkup(createElement(ScriptLanguageToggle))).toBe('');
  const folded = renderToStaticMarkup(
    createElement(ScriptLanguageFold, { language: 'rhai' }, 'let x = 1;'),
  );
  expect(folded).toMatch(
    /<details[^>]*><summary>Show Rhai · experimental sample<\/summary>let x = 1;<\/details>/,
  );
  expect(
    renderToStaticMarkup(createElement(ScriptLanguageFold, { language: 'luau' }, 'local x = 1')),
  ).toBe('local x = 1');
});

test('a figure is shown at twice its size where it fits, and one a phone shrinks can be enlarged', () => {
  const { Figure } = getMDXComponents();
  const render = (width: string, title?: string) =>
    renderToStaticMarkup(
      createElement(
        Lightbox,
        null,
        createElement(Figure, { src: '/a.png', alt: 'Alt', width, height: '10', title }),
      ),
    );
  const small = render('64');
  expect(small).toContain('width="128" height="20"');
  expect(small).not.toContain('role="button"');
  expect(small).not.toContain('figcaption');

  const wide = render('222', 'Caption');
  expect(wide).toContain('width="444" height="20"');
  expect(wide).toContain('role="button" tabindex="0" aria-haspopup="dialog"');
  expect(wide).toContain('<figcaption>Caption</figcaption>');
  expect(render('640')).toContain('width="640" height="10"');
});
