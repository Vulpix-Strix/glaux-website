import type { KeyboardEvent } from 'react';

import { m } from '@/paraglide/messages';

export const libraryTabs = ['rust', 'npm', 'native'] as const;
export type LibraryTab = (typeof libraryTabs)[number];

/** Tabs with a roving focus: the arrow keys, Home and End choose and focus another source. */
export function LibraryTabs({
  selected,
  counts,
  onChoose,
}: {
  selected: LibraryTab;
  /** Omitted until the lists are loaded. */
  counts?: Record<LibraryTab, number>;
  onChoose: (tab: LibraryTab) => void;
}) {
  const onKeyDown = (event: KeyboardEvent) => {
    const index = libraryTabs.indexOf(selected);
    const target = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: libraryTabs.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = libraryTabs[(target + libraryTabs.length) % libraryTabs.length];
    onChoose(next);
    document.getElementById(`credits-tab-${next}`)?.focus();
  };

  return (
    <div className="gx-credits-tabs" role="tablist" aria-label={m.credits_libraries_source_label()}>
      {libraryTabs.map((id) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`credits-tab-${id}`}
          aria-selected={selected === id}
          aria-controls="credits-panel"
          tabIndex={selected === id ? 0 : -1}
          onClick={() => onChoose(id)}
          onKeyDown={onKeyDown}
        >
          {m[`credits_libraries_tabs_${id}`]()}
          {counts && <span>{counts[id]}</span>}
        </button>
      ))}
    </div>
  );
}
