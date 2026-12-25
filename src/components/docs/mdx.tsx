import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Info, Lightbulb, MessageSquareWarning, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { MDXComponents } from 'mdx/types';

import { m } from '@/paraglide/messages';

import { Figure } from './figure';

const alerts: Record<string, { title: () => string; Icon: typeof Info }> = {
  note: { title: m.docs_alert_note, Icon: Info },
  tip: { title: m.docs_alert_tip, Icon: Lightbulb },
  important: { title: m.docs_alert_important, Icon: MessageSquareWarning },
  warning: { title: m.docs_alert_warning, Icon: TriangleAlert },
  caution: { title: m.docs_alert_caution, Icon: OctagonAlert },
};

/**
 * Fumadocs' callout, tagged with its GFM alert name (Note, Tip, Important…) so each kind can be styled.
 * The English title the alert plugin writes is replaced with the one of the page language.
 */
function Callout(props: Parameters<typeof defaultMdxComponents.Callout>[0]) {
  const kind = typeof props.title === 'string' ? props.title.toLowerCase() : undefined;
  const alert = kind ? alerts[kind] : undefined;
  if (!alert) return <defaultMdxComponents.Callout data-kind={kind} {...props} />;
  return (
    <defaultMdxComponents.Callout
      data-kind={kind}
      icon={<alert.Icon className="gx-callout-icon" aria-hidden="true" />}
      {...props}
      title={<span className="gx-callout-title">{alert.title()}</span>}
    />
  );
}

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Callout,
    Figure,
    ...components,
  } satisfies MDXComponents;
}

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
