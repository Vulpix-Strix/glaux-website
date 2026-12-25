import { useEffect, useState } from 'react';

import { SiteFooter, SiteHeader } from '@/components/landing/navigation';
import { Container } from '@/components/site/primitives';
import { SkipLink } from '@/components/site/skip-link';
import { SiteThemeSwitch } from '@/components/site/theme-switch';
import { useSurfaceTheme } from '@/components/site/use-surface-theme';
import type { EditorialFile } from '@/lib/credits/data';
import { m } from '@/paraglide/messages';
import type { Locale } from '@/paraglide/runtime';

import { Libraries } from './libraries';
import { People } from './people';
import { Resources } from './resources';

const PAGE = '/credits';
const sectionIds = ['people', 'resources', 'libraries'] as const;

export function CreditsPage({ lang, editorial }: { lang: Locale; editorial: EditorialFile }) {
  useSurfaceTheme();
  const current = useCurrentSection();
  return (
    <div className="glaux-theme gx-credits" id="top">
      <SkipLink />
      <SiteHeader lang={lang} page={PAGE}>
        <SiteThemeSwitch variant="credits" />
      </SiteHeader>
      <main id="main" tabIndex={-1}>
        <section className="gx-hero" aria-labelledby="credits-title">
          <Container className="gx-hero-grid">
            <div>
              <nav className="gx-credits-crumbs" aria-label={m.credits_breadcrumb()}>
                <ol>
                  <li>
                    <a href={`/${lang}`}>Glaux</a>
                  </li>
                  <li aria-current="page">{m.credits_hero_title()}</li>
                </ol>
              </nav>
              <h1 id="credits-title">{m.credits_hero_title()}</h1>
              <p className="gx-lead">{m.credits_hero_lead()}</p>
            </div>
            <CreditsRoll sections={editorial.sections} caption={m.credits_hero_figure()} />
          </Container>
        </section>
        <nav
          className="sticky top-0 z-20 border-y border-gx-border bg-gx-bg"
          aria-label={m.credits_nav_label()}
        >
          <Container className="flex gap-7 overflow-x-auto phone-down:gap-5">
            {sectionIds.map((id) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={current === id ? 'location' : undefined}
                className="inline-flex min-h-12 flex-none items-center border-b-2 border-transparent text-[14px] font-semibold text-gx-muted hover:border-gx-border-strong hover:text-gx-text aria-[current]:border-gx-accent aria-[current]:text-gx-text"
              >
                {m[`credits_nav_${id}`]()}
              </a>
            ))}
          </Container>
        </nav>
        <People sections={editorial.sections} />
        <Resources art={editorial.art} />
        <Libraries />
      </main>
      <SiteFooter lang={lang} page={PAGE} />
    </div>
  );
}

function CreditsRoll({
  sections,
  caption,
}: {
  sections: EditorialFile['sections'];
  caption: string;
}) {
  const label = sections
    .map(
      (section) =>
        `${section.title}: ${section.items.map((item) => (item.type === 'message' ? item.text : `${item.role}, ${item.name}`)).join('. ')}`,
    )
    .join('. ');
  return (
    <figure className="w-full max-w-120 min-w-0 justify-self-end tablet-down:justify-self-start">
      <div className="gx-frame">
        {/* One picture made of animated text, so it is announced as a single image. */}
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
        <div className="gx-credits-roll" role="img" aria-label={label}>
          {sections.map((section) => (
            <div key={section.title} aria-hidden="true">
              <p className="gx-credits-roll-title">{section.title}</p>
              {section.items.map((item) =>
                item.type === 'message' ? (
                  <p className="gx-credits-roll-message" key={item.text}>
                    {item.text}
                  </p>
                ) : (
                  <p className="gx-credits-roll-line" key={`${item.role}/${item.name}`}>
                    <span>{item.role}</span>
                    <i />
                    <span>{item.name}</span>
                  </p>
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-4 text-xs text-gx-muted">{caption}</figcaption>
    </figure>
  );
}

function useCurrentSection() {
  const [current, setCurrent] = useState<string>();
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setCurrent(visible[visible.length - 1].target.id);
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    for (const id of sectionIds) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);
  return current;
}
