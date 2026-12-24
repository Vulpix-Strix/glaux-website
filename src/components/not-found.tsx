import { DefaultNotFound } from 'fumadocs-ui/layouts/home/not-found';

import { SiteLayout } from './layouts/site';

export function NotFound() {
  return (
    <SiteLayout>
      <DefaultNotFound />
    </SiteLayout>
  );
}
