import { ArrowRight } from 'lucide-react';

import { Button, Container } from '@/components/site/primitives';
import { buildCommands } from '@/lib/landing/examples';
import { repositoryUrl } from '@/lib/landing/navigation';
import { track } from '@/lib/posthog';
import { m } from '@/paraglide/messages';

import { CodeBlock, SectionHeading } from './primitives';

export function DownloadOptions() {
  return (
    <section className="gx-section gx-sunken gx-dither" id="download">
      <Container>
        <SectionHeading
          eyebrow={m.landing_get_eyebrow()}
          title={m.landing_get_title()}
          lead={m.landing_get_lead()}
        />
        <div className="mt-10 grid grid-cols-3 gap-4 phone-down:grid-cols-[1fr]">
          {['Linux', 'macOS', 'Windows'].map((os) => (
            <article
              key={os}
              className="grid content-start gap-4 rounded-lg border border-gx-border bg-gx-raised p-6 tablet-down:p-4"
            >
              <h3 className="m-0 text-xl leading-7">{os}</h3>
              <p className="gx-small">{m.landing_get_binary()}</p>
              <Button className="min-h-12! px-6! text-base!" disabled>
                {m.landing_get_unavailable()}
                <span className="sr-only">: {os}</span>
              </Button>
            </article>
          ))}
        </div>
        <div className="gx-download-details mt-12 grid grid-cols-2 gap-8 tablet-down:gap-6 phone-down:grid-cols-1 phone-down:gap-10">
          <div>
            <h3>{m.landing_get_source()}</h3>
            <p>{m.landing_get_source_text()}</p>
            <CodeBlock code={buildCommands} label={m.landing_get_source()} terminal />
            <p className="gx-small mt-3">{m.landing_get_trust()}</p>
            <a
              className="gx-text-link"
              href={`${repositoryUrl}#build-from-source`}
              onClick={() => track('github_clicked', { source: 'download_source' })}
            >
              {m.landing_get_prerequisites()} <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <div>
            <h3>{m.landing_get_browser()}</h3>
            <p>{m.landing_get_browser_text()}</p>
            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-lg border-2 border-dashed border-gx-border p-5">
              <Button className="min-h-12! px-6! text-base!" disabled>
                {m.landing_get_browser_button()}
              </Button>
              <span className="gx-small">{m.landing_get_unavailable()}</span>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
