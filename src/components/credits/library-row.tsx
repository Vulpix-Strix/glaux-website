import { ChevronDown, ExternalLink } from 'lucide-react';
import { useState } from 'react';

import type { CreditEntry } from '@/lib/credits/browse';
import type { TextsSource } from '@/lib/credits/data';
import { m } from '@/paraglide/messages';

import { LicenseTexts } from './license-texts';

export const shortUrl = (url: string) => url.replace(/^https?:\/\//, '').replace(/\.git$/, '');

export function LibraryRow({ entry, source }: { entry: CreditEntry; source: TextsSource }) {
  const [opened, setOpened] = useState(false);
  const npm = 'scope' in entry ? entry : undefined;
  const sub = npm ? npm.author : entry.repository && shortUrl(entry.repository);
  return (
    <li>
      <details onToggle={(event) => event.currentTarget.open && setOpened(true)}>
        <summary className="gx-credits-row">
          <span className="flex min-w-0 flex-col">
            <span className="gx-credits-name">{entry.name}</span>
            {sub && <span className="gx-credits-sub">{sub}</span>}
          </span>
          <span className="gx-credits-version">{entry.version && `v${entry.version}`}</span>
          <span className="gx-credits-badge">{entry.license}</span>
          <ChevronDown size={16} />
        </summary>
        <div className="gx-credits-detail">
          <dl>
            <dt>{m.credits_libraries_details_license()}</dt>
            <dd>
              <code>{entry.license}</code>
            </dd>
            {npm?.author && (
              <>
                <dt>{m.credits_libraries_details_author()}</dt>
                <dd>{npm.author}</dd>
              </>
            )}
            {npm && (
              <>
                <dt>{m.credits_libraries_details_scope()}</dt>
                <dd>
                  {npm.scope === 'dev'
                    ? m.credits_libraries_details_dev()
                    : m.credits_libraries_details_runtime()}
                </dd>
              </>
            )}
            {npm && (
              <>
                <dt>{m.credits_libraries_details_direct()}</dt>
                <dd>
                  {npm.direct
                    ? m.credits_libraries_details_yes()
                    : m.credits_libraries_details_no()}
                </dd>
              </>
            )}
            {npm?.binaries && (
              <>
                <dt>{m.credits_libraries_details_binaries()}</dt>
                <dd>{npm.binaries.join(', ')}</dd>
              </>
            )}
            {entry.repository && (
              <>
                <dt>{m.credits_libraries_details_repository()}</dt>
                <dd>
                  <a href={entry.repository}>
                    {shortUrl(entry.repository)}
                    <ExternalLink size={16} />
                  </a>
                </dd>
              </>
            )}
          </dl>
          {entry.license.includes(' OR ') && (
            <p className="gx-small">{m.credits_libraries_dual()}</p>
          )}
          {opened && <LicenseTexts source={source} ids={entry.text_ids} />}
        </div>
      </details>
    </li>
  );
}
