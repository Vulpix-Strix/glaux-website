import { defineI18n } from 'fumadocs-core/i18n';

import { defaultDocsLanguage, docsLanguages } from '../i18n.ts';

export const i18n = defineI18n({
  defaultLanguage: defaultDocsLanguage,
  languages: docsLanguages,
  parser: 'dir',
});
