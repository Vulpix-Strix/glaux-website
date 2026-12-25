import type { Root } from 'mdast';
import { visit } from 'unist-util-visit';

/** Turns the `<article-id>/<file>` of an `asset:` reference into its public URL. */
export type ResolveAsset = (name: string) => string;

/**
 * Props and attributes that hold a URL, across the registered MDX components and plain HTML. Any
 * other value is text. A component that takes a file under another name needs it listed here.
 */
const resourceFields = new Set(['src', 'srcSet', 'poster', 'href', 'url', 'typeDescriptionLink']);

/** Resolves the value of a resource field. An `asset:` value must be a single, whole reference. */
export function assetUrl(value: string, resolve: ResolveAsset) {
  if (!value.startsWith('asset:')) return value;
  const [, name, suffix = ''] = /^asset:([^?#]*)(.*)$/s.exec(value)!;
  return resolve(name) + suffix;
}

interface EstreeNode {
  type?: string;
  value?: unknown;
  raw?: string;
  key?: { name?: string; value?: unknown };
  name?: { name?: unknown };
  expressions?: unknown[];
  quasis?: { value: { raw: string; cooked: string } }[];
}

/**
 * Rewrites the resource strings of the JavaScript inside JSX attributes and `{}` expressions.
 * `field` is the closest object key or JSX attribute around the value.
 */
function rewriteLiterals(value: unknown, resolve: ResolveAsset, field?: string) {
  if (!value || typeof value !== 'object') return;
  const node = value as EstreeNode;
  if (node.type === 'Property')
    return rewriteLiterals(node.value, resolve, String(node.key?.name ?? node.key?.value));
  if (node.type === 'JSXAttribute')
    return rewriteLiterals(node.value, resolve, String(node.name?.name));
  const isResource = field !== undefined && resourceFields.has(field);
  if (isResource && node.type === 'Literal' && typeof node.value === 'string') {
    const url = assetUrl(node.value, resolve);
    if (url !== node.value) Object.assign(node, { value: url, raw: JSON.stringify(url) });
    return;
  }
  if (isResource && node.type === 'TemplateLiteral') {
    const text = node.quasis!.map((quasi) => quasi.value.cooked).join('${…}');
    if (!text.startsWith('asset:')) return;
    // Interpolated references are not supported. The resolver rejects the whole template,
    // placeholders included, and names the article.
    if (node.expressions!.length) resolve(text.slice('asset:'.length));
    const url = assetUrl(text, resolve);
    node.quasis![0].value = { raw: url, cooked: url };
    return;
  }
  for (const child of Object.values(value)) rewriteLiterals(child, resolve, field);
}

/**
 * Resolves the `asset:` references of link and image URLs and of resource fields. Prose, code and
 * text fields that mention the syntax are left as written.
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
          const field = attribute.type === 'mdxJsxAttribute' ? attribute.name : undefined;
          if (typeof attribute.value !== 'string') rewriteLiterals(attribute, resolve, field);
          else if (field && resourceFields.has(field))
            attribute.value = assetUrl(attribute.value, resolve);
        }
      }
    });
  };
}
