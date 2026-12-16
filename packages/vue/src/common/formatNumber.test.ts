import { expect, describe, it } from 'vitest';
import { formatNumber } from './formatNumber';

const getOptions = (): Intl.NumberFormatOptions => ({
  currency: 'USD',
  style: 'currency',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

describe('formatNumber', () => {
  describe('formatNumber', () => {
    it('formats a number', () => {
      const expected = new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
      }).format(1234.56);
      expect(formatNumber(1234.56, undefined, getOptions())).toBe(expected);
    });

    it('formats a number with different options', () => {
      expect(formatNumber(0.1234, 'en-US', { style: 'percent' })).toBe('12%');
    });

    it('returns an empty string for null', () => {
      expect(formatNumber(null, 'en-US', getOptions())).toBe('');
    });
  });
});
