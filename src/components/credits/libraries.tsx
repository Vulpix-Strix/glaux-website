import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';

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

import { LibraryRow, shortUrl } from './library-row';
import { LibraryTabs, type LibraryTab } from './library-tabs';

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

/** The generated lists of libraries, fetched in the browser. `retry` asks for them again. */
function useCreditFiles() {
  const [files, setFiles] = useState<Files | 'failed' | null>(null);
  const [attempt, setAttempt] = useState(0);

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

  const retry = () => {
    setFiles(null);
    setAttempt(attempt + 1);
  };
  return { files, retry };
}

export function Libraries() {
  const { files, retry } = useCreditFiles();
  const [tab, setTab] = useState<LibraryTab>('rust');
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<FamilyFilter>('all');
  const [shown, setShown] = useState(FIRST_PAGE);

  const loaded = files && files !== 'failed' ? files : null;
  const lists: Record<LibraryTab, CreditEntry[]> = {
    rust: loaded?.glaux.libraries ?? [],
    npm: loaded?.npm.entries ?? [],
    native: loaded?.glaux.native ?? [],
  };
  const source: TextsSource = tab === 'npm' ? 'npm' : 'glaux';
  const counts = familyCounts(lists[tab], query);
  const rows = filterEntries(lists[tab], query, family);
  const visible = rows.slice(0, shown);

  const choose = (next: LibraryTab) => {
    setTab(next);
    setFamily('all');
    setShown(FIRST_PAGE);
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

        <LibraryTabs
          selected={tab}
          counts={
            loaded
              ? { rust: lists.rust.length, npm: lists.npm.length, native: lists.native.length }
              : undefined
          }
          onChoose={choose}
        />

        <div className="my-6 flex flex-wrap items-center gap-4">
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

        <div
          role="tabpanel"
          id="credits-panel"
          aria-labelledby={`credits-tab-${tab}`}
          tabIndex={-1}
        >
          <p className="mb-3 min-h-5 text-[13px]/5" aria-live="polite">
            {loaded && m.credits_libraries_summary({ shown: visible.length, total: rows.length })}
          </p>
          {!files && (
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a loading message, not a result
            <p className="px-4 py-8 text-center" role="status">
              {m.credits_libraries_loading()}
            </p>
          )}
          {files === 'failed' && (
            <p className="px-4 py-8 text-center" role="alert">
              {m.credits_libraries_failed()}{' '}
              <button
                type="button"
                className="gx-credits-link"
                onClick={(event) => {
                  // The button goes away while loading, so the focus stays on its panel.
                  event.currentTarget.closest<HTMLElement>('[role="tabpanel"]')?.focus();
                  retry();
                }}
              >
                {m.credits_libraries_retry()}
              </button>
            </p>
          )}
          {loaded && rows.length === 0 && (
            <div className="mt-8 rounded-lg border border-dashed border-gx-border-strong bg-gx-surface p-10 phone-down:p-6">
              <h3>{m.credits_libraries_empty_title()}</h3>
              <p>{m.credits_libraries_empty_text()}</p>
            </div>
          )}
          {visible.length > 0 && (
            <ul className="gx-credits-list m-0 list-none overflow-hidden rounded-lg border border-gx-border bg-gx-surface p-0">
              {visible.map((entry) => (
                <LibraryRow
                  key={`${tab}:${entry.name}@${entry.version}`}
                  entry={entry}
                  source={source}
                />
              ))}
            </ul>
          )}
          {rows.length > visible.length && (
            <div className="flex justify-center pt-4">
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
