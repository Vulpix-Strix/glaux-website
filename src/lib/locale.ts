import { baseLocale, isLocale, type Locale } from '@/paraglide/runtime';

/** The site locale of a `lang` route parameter. */
export const toSiteLocale = (value: string | undefined): Locale =>
  isLocale(value) ? value : baseLocale;
