import { ChevronDown, ExternalLink, Search } from 'lucide-react';
import { useEffect, useState, type KeyboardEvent } from 'react';

import { Button, Container } from '@/components/site/primitives';
import {
  familyCounts,
  filterEntries,
  licenseFamilies,
  type CreditEntry,
  type FamilyFilter,
} from '@/lib/credits/browse';
import { loadCredits, type GlauxFile, type NpmFile, type TextsSource } from '@/lib/credits/data';
import { m } from '@/paraglide/messages';

import { LicenseTexts } from './license-texts';

const tabs = ['rust', 'npm', 'native'] as const;
type Tab = (typeof tabs)[number];
type Files = { glaux: GlauxFile; npm: NpmFile };

const familyLabels = {
  all: m.credits_libraries_families_all,
  mit: m.credits_libraries_families_mit,
  apache: m.credits_libraries_families_apache,
  mitApache: m.credits_libraries_families_mit_apache,
  copyleft: m.credits_libraries_families_copyleft,
  other: m.credits_libraries_families_other,
} satisfies Record<FamilyFilter, () => string>;

const FIRST_PAGE = 12;
const NEXT_PAGE = 24;

const shortUrl = (url: string) => url.replace(/^https?:\/\//, '').replace(/\.git$/, '');

export function Libraries() {
  const [files, setFiles] = useState<Files | 'failed' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<Tab>('rust');
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<FamilyFilter>('all');
  const [shown, setShown] = useState(FIRST_PAGE);

  useEffect(() => {
    let current = true;
    Promise.all([loadCredits<GlauxFile>('glaux.json'), loadCredits<NpmFile>('npm.json')]).then(
      ([glaux, npm]) => current && setFiles({ glaux, npm }),
      () => current && setFiles('failed'),
    );
    return () => {
      current = false;
    };
    // A new attempt loads the files again.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [attempt]);

  const loaded = files && files !== 'failed' ? files : null;
  const lists: Record<Tab, CreditEntry[]> = {
    rust: loaded?.glaux.libraries ?? [],
    npm: loaded?.npm.entries ?? [],
    native: loaded?.glaux.native ?? [],
  };
  const source: TextsSource = tab === 'npm' ? 'npm' : 'glaux';
  const counts = familyCounts(lists[tab], query);
  const rows = filterEntries(lists[tab], query, family);
  const visible = rows.slice(0, shown);

  const choose = (next: Tab) => {
    setTab(next);
    setFamily('all');
    setShown(FIRST_PAGE);
  };
  const onTabKey = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : step
            ? (tabs.indexOf(tab) + step + tabs.length) % tabs.length
            : undefined;
    if (next === undefined) return;
    event.preventDefault();
    choose(tabs[next]);
    document.getElementById(`credits-tab-${tabs[next]}`)?.focus();
  };

  return (
    <section
      className="gx-section border-t border-gx-border bg-gx-sunken"
      id="libraries"
      aria-labelledby="libraries-title"
    >
      <Container>
        <p className="gx-eyebrow">{m.credits_libraries_eyebrow()}</p>
        <h2 id="libraries-title">{m.credits_libraries_title()}</h2>
        <p className="gx-lead">{m.credits_libraries_lead()}</p>

        <div
          className="gx-credits-tabs"
          role="tablist"
          aria-label={m.credits_libraries_source_label()}
        >
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`credits-tab-${id}`}
              aria-selected={tab === id}
              aria-controls="credits-panel"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => choose(id)}
              onKeyDown={onTabKey}
            >
              {m[`credits_libraries_tabs_${id}`]()}
              {loaded && <span>{lists[id].length}</span>}
            </button>
          ))}
        </div>

        <div className="gx-credits-toolbar my-6 flex flex-wrap items-center gap-4">
          <div className="relative max-w-105 flex-[1_1_280px]">
            <label className="sr-only" htmlFor="credits-search">
              {m.credits_libraries_search_label()}
            </label>
            <Search
              size={16}
              className="pointer-events-none absolute top-3.5 left-3 text-gx-muted"
            />
            <input
              id="credits-search"
              type="search"
              className="min-h-11 w-full rounded-gx border border-gx-border-strong bg-gx-surface pr-3 pl-10 text-[15px]/6 text-gx-text placeholder:text-gx-muted"
              value={query}
              placeholder={m.credits_libraries_search_placeholder()}
              onChange={(event) => {
                setQuery(event.target.value);
                setShown(FIRST_PAGE);
              }}
            />
          </div>
          <fieldset
            className="gx-credits-chips flex min-w-0 flex-wrap gap-2"
            aria-label={m.credits_libraries_filter_label()}
          >
            {(['all', ...licenseFamilies] as const)
              .filter((id) => id === 'all' || counts[id] > 0 || id === family)
              .map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={family === id}
                  onClick={() => {
                    setFamily(id);
                    setShown(FIRST_PAGE);
                  }}
                >
                  {familyLabels[id]()}
                  <small>
                    {id === 'all' ? filterEntries(lists[tab], query, 'all').length : counts[id]}
                  </small>
                </button>
              ))}
          </fieldset>
        </div>

        <div role="tabpanel" id="credits-panel" aria-labelledby={`credits-tab-${tab}`}>
          <p className="mb-3 min-h-5 text-[13px]/5" aria-live="polite">
            {loaded && m.credits_libraries_summary({ shown: visible.length, total: rows.length })}
          </p>
          {!files && (
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a loading message, not a result
            <p className="gx-credits-status px-4 py-8 text-center" role="status">
              {m.credits_libraries_loading()}
            </p>
          )}
          {files === 'failed' && (
            <p className="gx-credits-status px-4 py-8 text-center" role="alert">
              {m.credits_libraries_failed()}{' '}
              <button
                type="button"
                className="gx-credits-link"
                onClick={() => {
                  setFiles(null);
                  setAttempt(attempt + 1);
                }}
              >
                {m.credits_libraries_retry()}
              </button>
            </p>
          )}
          {loaded && rows.length === 0 && (
            <div className="gx-news-empty mt-8 rounded-lg border border-dashed border-gx-border-strong bg-gx-surface p-10 phone-down:p-6">
              <h3>{m.credits_libraries_empty_title()}</h3>
              <p>{m.credits_libraries_empty_text()}</p>
            </div>
          )}
          {visible.length > 0 && (
            <ul className="gx-credits-list m-0 list-none overflow-hidden rounded-lg border border-gx-border bg-gx-surface p-0">
              {visible.map((entry) => (
                <Row key={`${tab}:${entry.name}@${entry.version}`} entry={entry} source={source} />
              ))}
            </ul>
          )}
          {rows.length > visible.length && (
            <div className="gx-credits-more flex justify-center pt-4">
              <Button onClick={() => setShown(shown + NEXT_PAGE)}>
                {m.credits_libraries_more({
                  count: Math.min(NEXT_PAGE, rows.length - visible.length),
                })}
              </Button>
            </div>
          )}
          {loaded && tab === 'npm' && (
            <p className="gx-small">
              {m.credits_libraries_npm_note({
                platform: loaded.npm.platform,
                omitted: loaded.npm.omitted.join(', '),
              })}
            </p>
          )}
          {loaded && tab !== 'npm' && loaded.glaux.source.commit && (
            <p className="gx-small">
              {m.credits_libraries_glaux_note({ commit: loaded.glaux.source.commit.slice(0, 7) })}{' '}
              <a
                href={`${loaded.glaux.source.repository.replace(/\.git$/, '')}/commit/${loaded.glaux.source.commit}`}
              >
                {shortUrl(loaded.glaux.source.repository)}
              </a>
            </p>
          )}
        </div>
      </Container>
    </section>
  );
}

function Row({ entry, source }: { entry: CreditEntry; source: TextsSource }) {
  const [opened, setOpened] = useState(false);
  const npm = 'scope' in entry ? entry : undefined;
  const sub = npm ? npm.author : entry.repository && shortUrl(entry.repository);
  return (
    <li>
      <details onToggle={(event) => event.currentTarget.open && setOpened(true)}>
        <summary className="gx-credits-row">
          <span className="gx-credits-id flex min-w-0 flex-col">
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
