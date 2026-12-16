import { stringifyLocale } from './stringifyLocale';

// A server keeps the module for all its requests, and a part can get its locale from a request.
// The limit stops the growth of a cache.
const KEPT_VALUES = 100;

/**
 * Gives one shared `Intl` object for each locale and options. An `Intl` object is immutable, so
 * the parts that use the same locale and options share one, and a mount builds no new one.
 */
export function createIntlCache<Options, Value>(
  create: (locale: Intl.LocalesArgument, options: Options) => Value,
): (locale: Intl.LocalesArgument, options: Options) => Value {
  const cache = new Map<string, Value>();
  return (locale, options) => {
    const key = JSON.stringify({ locale: stringifyLocale(locale), options });
    let value = cache.get(key);
    if (value === undefined) {
      value = create(locale, options);
      if (cache.size === KEPT_VALUES) cache.clear();
      cache.set(key, value);
    }
    return value;
  };
}
