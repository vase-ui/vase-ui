import { expect, test, vi } from 'vitest';
import { createIntlCache } from './intlCache';

test('a locale and equal options give one object, and another locale or options another', () => {
  const create = vi.fn(
    (locale: Intl.LocalesArgument, options: Intl.DisplayNamesOptions) =>
      new Intl.DisplayNames(locale, options),
  );
  const getDisplayNames = createIntlCache(create);
  const names = getDisplayNames('de-DE', { type: 'dateTimeField' });

  expect(getDisplayNames(new Intl.Locale('de-DE'), { type: 'dateTimeField' })).toBe(names);
  expect(getDisplayNames('fr-FR', { type: 'dateTimeField' })).not.toBe(names);
  expect(getDisplayNames('de-DE', { type: 'dateTimeField', style: 'narrow' })).not.toBe(names);
  expect(create).toHaveBeenCalledTimes(3);
});

test('a cache does not keep each locale that it gets', () => {
  const getDisplayNames = createIntlCache(
    (locale, options: Intl.DisplayNamesOptions) => new Intl.DisplayNames(locale, options),
  );
  const names = getDisplayNames('en-US', { type: 'language' });
  for (let index = 0; index < 1000; index++) {
    getDisplayNames(`en-x-${index}`, { type: 'language' });
  }

  expect(getDisplayNames('en-US', { type: 'language' })).not.toBe(names);
});
