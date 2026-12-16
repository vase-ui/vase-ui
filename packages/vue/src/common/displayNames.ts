import { createIntlCache } from './intlCache';

export const getDisplayNames = createIntlCache(
  (locale, options: Intl.DisplayNamesOptions) => new Intl.DisplayNames(locale, options),
);
