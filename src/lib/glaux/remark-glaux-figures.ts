import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { Paragraph, Root } from 'mdast';
import type { Plugin } from 'unified';
import { visit } from 'unist-util-visit';

import { pngSize } from '../png.ts';

/** The parts of mdast-util-mdx's nodes this plugin reads, which mdast's types do not have. */
interface JsxAttribute {
  type: 'mdxJsxAttribute';
  name: string;
  value: string | { value: string };
}
interface JsxElement {
  type: 'mdxJsxFlowElement';
  name: string;
  attributes: JsxAttribute[];
}
interface EsmNode {
  type: string;
  data?: {
    estree?: {
      body: {
        type: string;
        source?: { value: string };
        specifiers?: { local: { name: string } }[];
      }[];
    };
  };
}

/** The files the page imports, by the name it gives them. */
function importedFiles(tree: Root, dirname: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const node of tree.children as EsmNode[]) {
    for (const statement of node.data?.estree?.body ?? []) {
      if (statement.type !== 'ImportDeclaration') continue;
      for (const { local } of statement.specifiers!)
        files.set(local.name, path.join(dirname, statement.source!.value));
    }
  }
  return files;
}

/**
 * Turns an image alone in its paragraph, which Glaux draws as a figure, into `<Figure>`
 * with the size of the file. Its title is the caption. Runs after Fumadocs' image plugin,
 * which has replaced each local image with an `<img>` of an import.
 */
export const remarkGlauxFigures: Plugin<[], Root> = () => (tree, file) => {
  let files: Map<string, string> | undefined;
  visit(tree, 'paragraph', (node: Paragraph, index, parent) => {
    const [image, ...rest] = node.children as unknown as JsxElement[];
    if (rest.length > 0 || image?.type !== 'mdxJsxFlowElement' || image.name !== 'img') return;
    const src = image.attributes.find((attribute) => attribute.name === 'src')?.value;
    if (typeof src !== 'object') return;
    files ??= importedFiles(tree, file.dirname!);
    const imageFile = files.get(src.value)!;
    const dimensions = pngSize(readFileSync(imageFile));
    if (!dimensions) throw new Error(`${imageFile} is not a PNG image`);
    const size = Object.entries(dimensions).map(([name, value]) => ({
      type: 'mdxJsxAttribute',
      name,
      value: String(value),
    }));
    (parent!.children as unknown[])[index!] = {
      type: 'mdxJsxFlowElement',
      name: 'Figure',
      attributes: [...image.attributes, ...size],
      children: [],
    };
  });
};
