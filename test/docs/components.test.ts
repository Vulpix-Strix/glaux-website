import { Lightbox } from 'fumadocs-ui/components/image-zoom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { getMDXComponents } from '@/components/docs/mdx';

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

test('a callout that is not an alert keeps its title, whatever it is', () => {
  const { Callout } = getMDXComponents();
  const html = renderToStaticMarkup(
    createElement(Callout, { title: 'Warning', 'data-kind': 'note' } as never, 'Body'),
  );
  expect(html).toContain('data-kind="note"');
  expect(html).toContain('>Warning<');
  expect(html).not.toContain('gx-callout-title');
});
