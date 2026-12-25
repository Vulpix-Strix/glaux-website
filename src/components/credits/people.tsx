import { ExternalLink } from 'lucide-react';

import { Action } from '@/components/landing/primitives';
import { Container } from '@/components/site/primitives';
import type { EditorialFile } from '@/lib/credits/data';
import { repositoryUrl } from '@/lib/landing/navigation';
import { m } from '@/paraglide/messages';

// The editorial inventory names its sections in English; unknown titles render as written.
const sectionTitles: Record<string, () => string> = {
  'Created by': m.credits_people_sections_created_by,
  'Special Thanks': m.credits_people_sections_special_thanks,
};

const personCard =
  'flex min-w-0 items-center gap-4 rounded-lg border border-gx-border bg-gx-surface p-6';

export function People({ sections }: { sections: EditorialFile['sections'] }) {
  return (
    <section className="gx-section" id="people" aria-labelledby="people-title">
      <Container className="flex flex-col gap-14">
        <h2 id="people-title" className="sr-only">
          {m.credits_people_title()}
        </h2>
        {sections.map((section) => (
          <div key={section.title}>
            <p className="gx-eyebrow">{sectionTitles[section.title]?.() ?? section.title}</p>
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-4 p-0">
              {section.items.map((item) =>
                item.type === 'message' ? (
                  <li className={personCard} key={item.text}>
                    <Initial name={item.text} featured />
                    <div className="grid min-w-0 justify-items-start gap-2">
                      <h3 className="m-0 text-[27px] leading-8 wrap-anywhere">{item.text}</h3>
                      <Action href={repositoryUrl}>
                        {m.credits_people_repository()}
                        <ExternalLink size={16} />
                      </Action>
                    </div>
                  </li>
                ) : (
                  <li className={personCard} key={`${item.role}/${item.name}`}>
                    <Initial name={item.name} />
                    <div className="grid min-w-0 justify-items-start gap-2">
                      <h3 className="m-0 wrap-anywhere">{item.name}</h3>
                      <span className="gx-tag">{item.role}</span>
                    </div>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </Container>
    </section>
  );
}

function Initial({ name, featured = false }: { name: string; featured?: boolean }) {
  return (
    <span
      className={`grid flex-none place-items-center border border-gx-border bg-gx-sunken font-gx-pixel leading-none font-normal text-gx-accent uppercase ${featured ? 'size-24 text-[54px]' : 'size-18 text-[36px]'}`}
      aria-hidden="true"
    >
      {Array.from(name)[0]}
    </span>
  );
}
