import { ExternalLink, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { Container } from '@/components/site/primitives';
import type { ArtEntry } from '@/lib/credits/data';
import { m } from '@/paraglide/messages';

import { LicenseTexts } from './license-texts';

type ArtKind = 'font' | 'icons' | 'cursors' | 'palette';

/**
 * Optional looks for the art in the inventory, by entry name. An entry with none (a new
 * one, say) renders from its own data alone.
 */
const artLooks: Record<string, { kind: ArtKind; tag: string }> = {
  'Pixel Code': { kind: 'font', tag: 'gx-tag-violet' },
  '1-bit Pixel Icons': { kind: 'icons', tag: 'gx-tag-lime' },
  'Simple Pixel Cursors': { kind: 'cursors', tag: 'gx-tag-gold' },
  'Zughy 32': { kind: 'palette', tag: 'gx-tag-orange' },
};

export function Resources({ art }: { art: ArtEntry[] }) {
  return (
    <section
      className="gx-section gx-credits-resources"
      id="resources"
      aria-labelledby="resources-title"
    >
      <Container>
        <p className="gx-eyebrow">{m.credits_resources_eyebrow()}</p>
        <h2 id="resources-title">{m.credits_resources_title()}</h2>
        <p className="gx-lead">{m.credits_resources_lead()}</p>
        <ul className="mt-10 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-4 p-0">
          {art.map((entry) => (
            <ArtCard key={entry.name} entry={entry} />
          ))}
        </ul>
      </Container>
    </section>
  );
}

function ArtCard({ entry }: { entry: ArtEntry }) {
  const [opened, setOpened] = useState(false);
  const look = artLooks[entry.name];
  return (
    <li className="gx-credits-art-card flex min-w-0 flex-col overflow-hidden rounded-lg border border-gx-border bg-gx-surface">
      <div
        className="gx-credits-preview grid h-33 place-items-center border-b border-gx-border bg-[#181215] font-gx-pixel text-[54px] leading-none text-[#dff6f5]"
        aria-hidden="true"
      >
        {look?.kind === 'font' ? 'Aa' : Array.from(entry.name)[0]}
      </div>
      <div className="gx-credits-art-body grid justify-items-start gap-2 p-5">
        {look && (
          <span className={`gx-tag ${look.tag}`}>
            {m[`credits_resources_kinds_${look.kind}`]()}
          </span>
        )}
        <h3 className="m-0">
          {entry.repository ? (
            <a
              href={entry.repository}
              className="inline-flex items-center gap-1.5 text-gx-text hover:text-gx-link"
            >
              {entry.name}
              <ExternalLink size={16} />
            </a>
          ) : (
            entry.name
          )}
        </h3>
        {entry.author && (
          <p className="text-[14px] leading-[22px]">
            {m.credits_resources_by({ author: entry.author })}
          </p>
        )}
        {entry.license ? (
          <span className="gx-credits-badge">{entry.license}</span>
        ) : (
          <span className="gx-credits-badge gx-credits-badge-warning">
            <TriangleAlert size={16} />
            {m.credits_resources_not_stated()}
          </span>
        )}
        <details
          className="w-full"
          onToggle={(event) => event.currentTarget.open && setOpened(true)}
        >
          <summary className="inline-flex min-h-11 items-center text-sm/5 font-semibold text-gx-link hover:underline">
            {m.credits_libraries_texts()}
          </summary>
          {opened && <LicenseTexts source="glaux" ids={entry.text_ids} />}
        </details>
      </div>
    </li>
  );
}
