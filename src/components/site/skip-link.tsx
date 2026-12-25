import { m } from '@/paraglide/messages';

export function SkipLink() {
  return (
    <a
      className="absolute -top-25 left-4 z-30 bg-gx-accent px-4 py-2 text-gx-bg focus:top-4"
      href="#main"
    >
      {m.landing_skip()}
    </a>
  );
}
