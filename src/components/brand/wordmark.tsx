import type { ComponentProps } from 'react';

/** The pixel wordmark: "glaux" followed by the cyan cursor block. */
export function Wordmark(props: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      className={`inline-flex shrink-0 items-end gap-1 font-gx-pixel text-[27px]/[27px] font-normal text-gx-text ${props.className ?? ''}`}
    >
      glaux
      <span className="mb-px h-4.5 w-2.25 bg-gx-accent" aria-hidden="true" />
    </span>
  );
}
