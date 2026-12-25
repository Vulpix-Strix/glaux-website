import { createFileRoute, redirect } from '@tanstack/react-router';

import { baseLocale } from '@/paraglide/runtime';

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    throw redirect({ to: '/$lang', params: { lang: baseLocale } });
  },
});
