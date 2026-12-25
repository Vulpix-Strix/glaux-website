import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';

import { Container } from '@/components/site/primitives';
import { firstGame } from '@/lib/landing/examples';
import { apiLinks, documentationLinks } from '@/lib/landing/navigation';
import { track } from '@/lib/posthog';
import { m } from '@/paraglide/messages';

import { CodeBlock, SectionHeading } from './primitives';

const gettingStartedSteps = ['create', 'run', 'edit', 'play'] as const;

export function LearningResources() {
  return (
    <section className="gx-section gx-paper gx-dither" id="learn">
      <Container className="grid grid-cols-2 gap-16 desktop-down:gap-8 tablet-down:grid-cols-[1fr] tablet-down:gap-10">
        <div>
          <SectionHeading
            eyebrow={m.landing_learn_eyebrow()}
            title={m.landing_learn_title()}
            lead={m.landing_learn_lead()}
          />
          <p className="gx-small mt-3">{m.landing_learn_docs_note()}</p>
          <ul className="mt-8 border-t border-gx-border-strong">
            {documentationLinks.map(({ id, slug }) => (
              <li key={id}>
                <Link
                  to="/$lang/docs/$"
                  params={{ lang: 'en', _splat: slug }}
                  hrefLang="en"
                  onClick={() => track('docs_opened', { source: 'learn_guides' })}
                  className="flex items-center justify-between gap-4 border-b border-gx-border py-5 text-gx-text hover:bg-gx-sunken"
                >
                  <span>
                    <b className="block text-xl leading-7 font-[650]">
                      {m[`landing_learn_links_${id}_title`]()}
                    </b>
                    <span className="block text-[15px] text-gx-muted">
                      {m[`landing_learn_links_${id}_text`]()}
                    </span>
                  </span>
                  <ArrowRight className="shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="gx-tags gx-categories flex flex-wrap items-center gap-2">
            {apiLinks.map(({ id, slug, tone }) => (
              <Link
                to="/$lang/docs/$"
                params={{ lang: 'en', _splat: slug }}
                hrefLang="en"
                onClick={() => track('docs_opened', { source: 'learn_api' })}
                className={`gx-tag gx-tag-${tone}`}
                key={id}
              >
                {m[`landing_learn_categories_${id}`]()}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h3>{m.landing_learn_steps_title()}</h3>
          <ol className="gx-steps">
            {gettingStartedSteps.map((id) => (
              <li key={id}>{m[`landing_learn_steps_${id}`]()}</li>
            ))}
          </ol>
          <CodeBlock code={firstGame} label={m.landing_learn_steps_title()} numbered />
        </div>
      </Container>
    </section>
  );
}
