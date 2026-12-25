import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Info, Lightbulb, MessageSquareWarning, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { MDXComponents } from 'mdx/types';

import type { AlertKind } from '@/lib/glaux/remark-github-alerts';
import { m } from '@/paraglide/messages';

import { Figure } from './figure';

const alerts: Record<AlertKind, { title: () => string; Icon: typeof Info }> = {
  note: { title: m.docs_alert_note, Icon: Info },
  tip: { title: m.docs_alert_tip, Icon: Lightbulb },
  important: { title: m.docs_alert_important, Icon: MessageSquareWarning },
  warning: { title: m.docs_alert_warning, Icon: TriangleAlert },
  caution: { title: m.docs_alert_caution, Icon: OctagonAlert },
};

type CalloutProps = Parameters<typeof defaultMdxComponents.Callout>[0] & {
  /** Set by the alert plugin on the callouts it writes. */
  alert?: AlertKind;
};

/**
 * Fumadocs' callout. A GFM alert is tagged with its kind so each one can be styled, and its
 * English title is replaced with the one of the page language.
 */
function Callout({ alert: kind, ...props }: CalloutProps) {
  if (!kind) return <defaultMdxComponents.Callout {...props} />;
  const { title, Icon } = alerts[kind];
  return (
    <defaultMdxComponents.Callout
      data-kind={kind}
      icon={<Icon className="gx-callout-icon" aria-hidden="true" />}
      {...props}
      title={<span className="gx-callout-title">{title()}</span>}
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
