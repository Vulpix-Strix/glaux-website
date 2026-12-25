import { useEffect, useState } from 'react';

import { loadTexts, type TextsSource } from '@/lib/credits/data';
import type { LicenseText } from '@/lib/credits/glaux';
import { m } from '@/paraglide/messages';

export function LicenseTexts({ source, ids }: { source: TextsSource; ids: number[] }) {
  const [texts, setTexts] = useState<LicenseText[] | 'failed' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    loadTexts(source).then(
      (loaded) => current && setTexts(loaded),
      () => current && setTexts('failed'),
    );
    return () => {
      current = false;
    };
    // A new attempt loads the texts again.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [source, attempt]);

  if (texts === 'failed') {
    return (
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an error, not a result
      <p className="px-4 py-8 text-center" role="status">
        {m.credits_libraries_texts_failed()}{' '}
        <button
          type="button"
          className="gx-credits-link"
          onClick={(event) => {
            // The button goes away while loading, so the focus returns to what opened the texts.
            event.currentTarget.closest('details')?.querySelector('summary')?.focus();
            setTexts(null);
            setAttempt(attempt + 1);
          }}
        >
          {m.credits_libraries_retry()}
        </button>
      </p>
    );
  }
  if (!texts)
    return (
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a loading message, not a result
      <p className="px-4 py-8 text-center" role="status">
        {m.credits_libraries_texts_loading()}
      </p>
    );
  return (
    <div className="gx-credits-texts mt-4 grid gap-4">
      {ids.map((id) => (
        <figure key={id}>
          <figcaption>{texts[id].title}</figcaption>
          {/* The text scrolls, so the keyboard has to reach it. */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <pre tabIndex={0} aria-label={texts[id].title}>
            {texts[id].content}
          </pre>
        </figure>
      ))}
    </div>
  );
}
