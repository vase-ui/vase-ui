import { createIntlCache } from './intlCache';

export const getRelativeTimeFormat = createIntlCache(
  (locale, options: Intl.RelativeTimeFormatOptions) => new Intl.RelativeTimeFormat(locale, options),
);
