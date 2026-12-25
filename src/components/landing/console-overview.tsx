import { Container } from '@/components/site/primitives';
import { consoleFacts } from '@/lib/landing/console';
import { editorCode, languageExamples } from '@/lib/landing/examples';
import { track } from '@/lib/posthog';
import { m } from '@/paraglide/messages';

import { CodeBlock, Icon, SectionHeading } from './primitives';

const featureSplit =
  'gx-feature grid items-center gap-16 desktop-down:gap-8 tablet-down:grid-cols-[1fr] tablet-down:gap-10';

export function MachineFacts() {
  return (
    <section className="gx-facts-band" aria-label={m.landing_facts_label()}>
      <Container>
        <dl className="gx-facts">
          {consoleFacts.map(({ id, value }) => (
            <div key={id}>
              <dt>{value}</dt>
              <dd>{m[`landing_facts_${id}`]()}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

const editorItems = [0, 1, 2, 3] as const;

const capabilities = [
  { id: 'sprites', icon: 'sprites' },
  { id: 'sound', icon: 'sfx' },
  { id: 'projects', icon: 'code' },
] as const;

export function ConsoleOverview() {
  return (
    <section className="gx-section" id="features">
      <Container>
        <SectionHeading
          eyebrow={m.landing_features_eyebrow()}
          title={m.landing_features_title()}
          lead={m.landing_features_lead()}
        />
        <div className={`${featureSplit} grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div>
            <p className="gx-eyebrow">{m.landing_features_editor()}</p>
            <h3 className="text-3xl leading-9 phone-down:text-[26px]/8">
              {m.landing_features_editor_title()}
            </h3>
            <p>{m.landing_features_editor_lead()}</p>
            <ul className="gx-feature-list">
              {editorItems.map((item) => (
                <li key={item}>{m[`landing_features_items_${item}`]()}</li>
              ))}
            </ul>
          </div>
          <div>
            <CodeBlock code={editorCode} label={m.landing_features_editor_title()} numbered />
            <aside className="gx-signature">
              <code>spr(tile, x, y, [w], [h], [flip_x], [flip_y], [palette])</code>
              <p>{m.landing_features_signature()}</p>
              <small>
                <a
                  className="gx-text-link"
                  href="/en/docs/api/graphics/spr"
                  hrefLang="en"
                  onClick={() => track('docs_opened', { source: 'features' })}
                >
                  {m.landing_features_signature_docs()}
                </a>
              </small>
            </aside>
          </div>
        </div>
        <div className={`${featureSplit} grid-cols-[minmax(0,7fr)_minmax(0,5fr)]`}>
          <div className="gx-language-examples">
            <div>
              <p>
                <span className="gx-tag">Luau</span> {m.landing_features_default()}
              </p>
              <CodeBlock code={languageExamples.luau} label="Luau" />
            </div>
            <div>
              <p>
                <span className="gx-tag gx-tag-gold">Rhai</span>{' '}
                {m.landing_features_experimental_label()}
              </p>
              <CodeBlock code={languageExamples.rhai} label="Rhai" />
            </div>
          </div>
          <div>
            <p className="gx-eyebrow">{m.landing_features_languages()}</p>
            <h3 className="text-3xl leading-9 phone-down:text-[26px]/8">
              {m.landing_features_languages_title()}
            </h3>
            <p>{m.landing_features_languages_lead()}</p>
            <p>{m.landing_features_experimental()}</p>
          </div>
        </div>
        <div className="mt-32 grid grid-cols-3 gap-8 border-t-2 border-dashed border-gx-border pt-12 tablet-down:mt-20 tablet-down:gap-6 phone-down:mt-16 phone-down:grid-cols-[1fr] phone-down:gap-8 phone-down:pt-8">
          {capabilities.map(({ id, icon }) => (
            <article key={id}>
              <header className="mb-3 flex items-center gap-3 tablet-down:flex-col tablet-down:items-start phone-down:flex-row phone-down:items-center">
                <Icon name={icon} />
                <h3 className="m-0 text-xl leading-7">
                  {m[`landing_features_cards_${id}_title`]()}
                </h3>
              </header>
              <p className="text-[15px] leading-6">{m[`landing_features_cards_${id}_text`]()}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
