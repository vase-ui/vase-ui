import { describe, expect, it } from 'vitest';
import { createNumberText } from './text';
import { roundInRange, stepValue, type Step, type StepLimits } from './step';

const keep = (value: number) => value;

/** One step from `from`, with the limits of a field with no range, no snap and no format. */
function step(from: number, change: Partial<Step>, limits: Partial<StepLimits> = {}) {
  return stepValue(
    from,
    { direction: 1, amount: 1, count: 1, small: false, ...change },
    { snap: false, min: undefined, max: undefined, round: keep, ...limits },
  );
}

describe('a step', () => {
  it.each([
    ['adds its amount', 1.3, {}, {}, 2.3],
    ['subtracts it down', 1.3, { direction: -1 }, {}, 0.3],
    ['adds the amount for each count', 1, { amount: 0.5, count: 3 }, {}, 2.5],
    ['goes into the range at max', 9.5, {}, { max: 10 }, 10],
    ['goes into the range at min', 2, { direction: -1, amount: 5 }, { min: 0 }, 0],
    ['moves a value above max to max', 15, {}, { max: 10 }, 10],
    ['gives the value at its bound', 10, {}, { max: 10 }, 10],
  ] as [string, number, Partial<Step>, Partial<StepLimits>, number][])(
    '%s',
    (_name, from, change, limits, expected) => {
      expect(step(from, change, limits)).toBe(expected);
    },
  );
});

describe('the binary noise of a step', () => {
  it.each([
    ['0.2 + 0.1', 0.2, 0.1, 0.3],
    ['-0.1 - 0.2', -0.1, -0.2, -0.3],
    ['0.7 + 0.1', 0.7, 0.1, 0.8],
    ['0.1 + 0.2 + 0.3', 0.1 + 0.2, 0.3, 0.6],
    ['0.0004 + 0.0001', 0.0004, 0.0001, 0.0005],
    ['1.23456 + 1', 1.23456, 1, 2.23456],
    ['a safe integer', Number.MAX_SAFE_INTEGER - 1, 1, Number.MAX_SAFE_INTEGER],
  ])('removes the noise of %s', (_name, from, amount, expected) => {
    const direction = amount < 0 ? -1 : 1;
    expect(step(from, { direction, amount: Math.abs(amount) })).toBe(expected);
  });

  it.each([
    ['1000000.1 + 0.2', 1000000.1, 0.2, 1, 1000000.3],
    ['100000000000000.1 + 0.1', 100000000000000.1, 0.1, 1, 100000000000000.2],
    ['100000000000000.02 - 100000000000000', 100000000000000.02, -1e14, 1, 0.02],
    ['100000.00000000007 - 100000', 100000.00000000007, -10, 10000, 0.00000000007],
    ['6.1 + 9000000000.00003', 6.1, 900000.000000003, 10000, 9000000006.10003],
    ['10.1 - 10', 10.1, -10, 1, 0.1],
    ['0.3 - 3 * 0.1', 0.3, -0.1, 3, 0],
    ['100000.00000000006 - 100000', 100000.00000000006, -10, 10000, 0.00000000006],
  ])('VUE-243: adds the digits of each number: %s', (_name, from, amount, count, expected) => {
    const direction = amount < 0 ? -1 : 1;
    expect(step(from, { direction, amount: Math.abs(amount), count })).toBe(expected);
  });

  it.each([true, false])('keeps a step of 1e-16 with snap: %j', (snap) => {
    const first = step(0.95, { amount: 1e-16 }, { snap });
    expect(first).toBe(0.9500000000000001);
    expect(step(first, { amount: 1e-16 }, { snap })).toBe(0.9500000000000002);
  });

  it('keeps a digit of the start that no calculation made', () => {
    expect(step(0.1000000000000001, { amount: 0.1 })).toBe(0.2000000000000001);
  });

  it('removes the noise of the start before the format rounds down', () => {
    const { round } = createNumberText('en-US', {
      maximumFractionDigits: 2,
      roundingMode: 'floor',
    });
    expect(step(10.1, { direction: -1, amount: 10 }, { round })).toBe(0.1);
  });

  const multiply = (tick: number, cents: number) => tick * (cents / 100);

  it.each([
    { name: 'multiplies a price', balance: multiply, snap: true },
    { name: 'multiplies a price, with no snap', balance: multiply, snap: false },
    {
      name: 'adds prices',
      balance: (tick: number, cents: number) => {
        let sum = 0;
        for (let i = 0; i < Math.abs(tick); i += 1) sum += Math.sign(tick) * (cents / 100);
        return sum;
      },
      snap: true,
    },
    {
      name: 'subtracts prices',
      balance: (tick: number, cents: number) => (1995 + tick * cents) / 100 - 19.95,
      snap: true,
    },
  ])(
    'gives a whole number of cents from the result of a calculation that $name',
    ({ balance, snap }) => {
      const failures: string[] = [];
      for (const cents of [1, 3, 10, 15, 25]) {
        for (let tick = -60; tick <= 60; tick += 1) {
          const from = balance(tick, cents);
          for (const count of [-3, -1, 1, 3]) {
            const direction = count < 0 ? -1 : 1;
            const expected = ((tick + count) * cents) / 100;
            const change = { direction, amount: cents / 100, count: Math.abs(count) } as const;
            const actual = step(from, change, { snap });
            // A sum of 0 can be -0 in the expected number
            if (actual !== expected)
              failures.push(`${from} + ${count} * ${cents} cents: ${actual}`);
          }
        }
      }
      expect(failures).toEqual([]);
    },
  );

  it('preserves high-significance step values', () => {
    expect(step(0, { amount: 0.1234567890123456 })).toBe(0.1234567890123456);
  });
});

describe('snapOnStep', () => {
  const snap = { snap: true };

  it.each([
    ['5 on a step of 1', 4, {}, {}, 5],
    ['5.5 down to 5 on a step up', 4.5, {}, {}, 5],
    ['-0.3 down to -1 on a step up', -1.3, {}, {}, -1],
    ['9 down to 5 on a step of 5 up', 4, { amount: 5 }, {}, 5],
    ['12 down to 10 on a step of 5 up', 7, { amount: 5 }, {}, 10],
    ['5.5 up to 6 on a step down', 6.5, { direction: -1 }, {}, 6],
    ['-0.3 up to 0 on a step down', 0.7, { direction: -1 }, {}, 0],
    ['9 up to 10 on a step of 5 down', 14, { direction: -1, amount: 5 }, {}, 10],
    ['12 up to 15 on a step of 5 down', 17, { direction: -1, amount: 5 }, {}, 15],
    ['100.1 + 0.1 to 100.2', 100.1, { amount: 0.1 }, {}, 100.2],
    ['100.1 - 0.1 to 100', 100.1, { direction: -1, amount: 0.1 }, {}, 100],
    ['0.01 + 0.01 to 0.02', 0.01, { amount: 0.01 }, {}, 0.02],
    ['3.2 + 0.2 to 3.4 from min 3', 3.2, { amount: 0.2 }, { min: 3 }, 3.4],
    ['a small step to the nearest', 0.05, { amount: 0.1, small: true }, {}, 0.2],
    [
      'a small step down to the nearest',
      -0.05,
      { direction: -1, amount: 0.1, small: true },
      {},
      -0.2,
    ],
    ['a small step at a tie up', 0.25, { amount: 0.1, small: true }, {}, 0.4],
    ['a small step at a tie down', 0.25, { direction: -1, amount: 0.1, small: true }, {}, 0.1],
    ['16384 + 0.01 to 16384.01 from min 0', 16384, { amount: 0.01 }, { min: 0 }, 16384.01],
    ['0.01 + 0.01 to 0.02 from min -40000', 0.01, { amount: 0.01 }, { min: -40000 }, 0.02],
    ['0 + 0.01 to 0.01 from min -10000000', 0, { amount: 0.01 }, { min: -10_000_000 }, 0.01],
    ['-0.1 + 0.1 to 0 from min -5.3', -0.1, { amount: 0.1 }, { min: -5.3 }, 0],
    ['-0.1 + 0.1 to -0.05 from min -0.95', -0.1, { amount: 0.1 }, { min: -0.95 }, -0.05],
    ['0.72 - 0.1 to 0.65 from min 0.05', 0.72, { direction: -1, amount: 0.1 }, { min: 0.05 }, 0.65],
    ['0.8 + 0.1 to a max of 0.85', 0.1 + 0.7, { amount: 0.1 }, { max: 0.85 }, 0.85],
    ['2 to 3 from a distant min', 2, {}, { min: Number.MIN_SAFE_INTEGER + 1 }, 3],
    ['1700000000 + 0.000001', 1_700_000_000, { amount: 0.000001 }, {}, 1700000000.000001],
    ['-1 up to 0 on a step of 1e12', -1, { amount: 1e12 }, {}, 0],
    ['1 down to 0 on a step of 1e12', 1, { direction: -1, amount: 1e12 }, {}, 0],
    ['a small step of 1e12 below its middle', 5e11 - 1, { amount: 1e12, small: true }, {}, 1e12],
    ['13 to a max of 10', 10, { amount: 3 }, { min: 0, max: 10 }, 10],
    ['-13 to a min of -10', -10, { direction: -1, amount: 3 }, { min: -10, max: 0 }, -10],
  ] as [string, number, Partial<Step>, Partial<StepLimits>, number][])(
    'snaps %s',
    (_name, from, change, limits, expected) => {
      expect(step(from, change, { ...snap, ...limits })).toBe(expected);
    },
  );

  it('preserves the exact value with no snap', () => {
    expect(step(4.7, { amount: 5 })).toBe(9.7);
    expect(step(17.3, { direction: -1, amount: 5 })).toBe(12.3);
  });
});

describe('the rounding of the format', () => {
  const round = (format: Intl.NumberFormatOptions) => createNumberText('en-US', format).round;

  it('applies roundingMode after the snap', () => {
    const floor = round({ maximumFractionDigits: 2, roundingMode: 'floor' });
    expect(step(1.238, { amount: 0.001 }, { snap: true, round: floor })).toBe(1.23);
  });

  it('clamps the final value after percent rounding crosses max', () => {
    const percent = round({ style: 'percent', maximumFractionDigits: 2 });
    expect(roundInRange(0.01236, { min: undefined, max: 0.01235, round: percent })).toBe(0.01235);
  });

  it('clamps the final value after directional percent rounding crosses min', () => {
    const percent = round({ style: 'percent', maximumFractionDigits: 2, roundingMode: 'floor' });
    expect(roundInRange(0.01234, { min: 0.01235, max: undefined, round: percent })).toBe(0.01235);
  });

  it('clamps before rounding for non-integer bounds', () => {
    // 0.4 goes to min 0.6 first, and the format shows that as 1. A rounding first would give 0.
    const integer = round({ maximumFractionDigits: 0 });
    expect(roundInRange(0.4, { min: 0.6, max: 10, round: integer })).toBe(1);
  });

  it('keeps rounded out-of-range values when clamping is disabled', () => {
    const twoDigits = round({ maximumFractionDigits: 2 });
    expect(roundInRange(12.349, { min: undefined, max: undefined, round: twoDigits })).toBe(12.35);
  });
});
