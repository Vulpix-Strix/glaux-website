import type { ReactNode } from 'react';

import { SiteFooter, SiteHeader } from '@/components/landing/navigation';
import { SkipLink } from '@/components/site/skip-link';
import { SiteThemeSwitch } from '@/components/site/theme-switch';
import { useSurfaceTheme } from '@/components/site/use-surface-theme';
import type { Locale } from '@/paraglide/runtime';
export function EditorialShell({
  lang,
  page,
  children,
  languagePaths,
}: {
  lang: Locale;
  page: string;
  children: ReactNode;
  languagePaths?: Partial<Record<Locale, string>>;
}) {
  useSurfaceTheme();
  return (
    <div
      className="glaux-theme gx-editorial flex min-h-screen w-full min-w-0 flex-col bg-gx-bg font-gx-sans text-base leading-relaxed text-gx-text antialiased"
      id="top"
    >
      <SkipLink />
      <SiteHeader lang={lang} page={page} languagePaths={languagePaths}>
        <SiteThemeSwitch variant="editorial" />
      </SiteHeader>
      {children}
      <SiteFooter lang={lang} page={page} />
    </div>
  );
}
