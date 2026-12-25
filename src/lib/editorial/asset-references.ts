import type { Root } from 'mdast';
import { visit } from 'unist-util-visit';

/** Turns the `<article-id>/<file>` of an `asset:` reference into its public URL. */
export type ResolveAsset = (name: string) => string;

// A reference is a whole URL or string value, never part of a sentence.
const reference = /^asset:([^\s?#]*)([?#]\S*)?$/;

export function assetUrl(value: string, resolve: ResolveAsset) {
  const match = reference.exec(value);
  return match ? resolve(match[1]) + (match[2] ?? '') : value;
}

interface EstreeNode {
  type?: string;
  value?: unknown;
  raw?: string;
  expressions?: unknown[];
  quasis?: { value: { raw: string; cooked: string } }[];
}

// Rewrites the string literals of the JavaScript inside JSX attributes and `{}` expressions.
function rewriteLiterals(value: unknown, resolve: ResolveAsset) {
  if (!value || typeof value !== 'object') return;
  const node = value as EstreeNode;
  if (node.type === 'Literal' && typeof node.value === 'string') {
    const url = assetUrl(node.value, resolve);
    if (url !== node.value) Object.assign(node, { value: url, raw: JSON.stringify(url) });
    return;
  }
  if (node.type === 'TemplateLiteral' && node.expressions?.length === 0) {
    const [quasi] = node.quasis!;
    const url = assetUrl(quasi.value.cooked, resolve);
    if (url !== quasi.value.cooked) quasi.value = { raw: url, cooked: url };
    return;
  }
  for (const child of Object.values(value)) rewriteLiterals(child, resolve);
}

/**
 * Resolves `asset:` references in link and image URLs, JSX attributes and expressions. Prose and
 * code that mention the syntax are left as written.
 */
export function remarkAssetReferences(resolve: ResolveAsset) {
  return (tree: Root) => {
    visit(tree, (node) => {
      if (node.type === 'image' || node.type === 'link' || node.type === 'definition') {
        node.url = assetUrl(node.url, resolve);
      } else if (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') {
        rewriteLiterals(node.data, resolve);
      } else if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
        for (const attribute of node.attributes) {
          if (typeof attribute.value === 'string')
            attribute.value = assetUrl(attribute.value, resolve);
          else rewriteLiterals(attribute, resolve);
        }
      }
    });
  };
}
