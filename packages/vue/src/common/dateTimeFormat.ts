import { createIntlCache } from './intlCache';

export const getDateTimeFormat = createIntlCache(
  (locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options),
);
