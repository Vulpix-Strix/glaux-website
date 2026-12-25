import { Action } from '@/components/landing/primitives';
import { Container } from '@/components/site/primitives';
import { useSurfaceTheme } from '@/components/site/use-surface-theme';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';

import { SiteLayout } from './layouts/site';

export function NotFound() {
  useSurfaceTheme();
  return (
    <SiteLayout className="glaux-theme bg-gx-bg font-gx-sans text-gx-text">
      <Container className="flex flex-1 flex-col items-center justify-center py-16">
        <div className="flex w-full max-w-120 flex-col items-center rounded-lg border border-gx-border bg-gx-surface px-6 py-10 text-center shadow-gx-pixel">
          <p className="font-gx-pixel text-[96px] leading-none text-gx-accent">404</p>
          <h1 className="mt-6 text-3xl leading-9 font-bold text-balance">{m.not_found_title()}</h1>
          <p className="mt-3 mb-8 text-pretty text-gx-muted">{m.not_found_text()}</p>
          <Action href={`/${getLocale()}`} primary>
            {m.not_found_home()}
          </Action>
        </div>
      </Container>
    </SiteLayout>
  );
}
