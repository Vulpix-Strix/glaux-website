import { HomeLayout } from 'fumadocs-ui/layouts/home';
import type { ReactNode } from 'react';

import { appName } from '@/lib/site';
import { getLocale } from '@/paraglide/runtime';

export function SiteLayout({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <HomeLayout nav={{ title: appName, url: `/${getLocale()}` }} className={className}>
      {children}
    </HomeLayout>
  );
}
