import { describe, expect, it } from 'vitest';
import { findTarget, getCellMove, getDayMove } from './keys';
import { createWeek, getMonthCells, getYearCells, startOfWeek } from './pages';
import type { DayOfWeek } from '../common/date-time/temporal';

const day = (text: string) => Temporal.PlainDate.from(text);
const text = (date: Temporal.PlainDate | null) => date?.toString() ?? null;

interface Rules {
  canFocus?: (cell: Temporal.PlainDate) => boolean;
  min?: Temporal.PlainDate;
  max?: Temporal.PlainDate;
}

describe('getDayMove', () => {
  it.each([
    { key: 'ArrowRight', shiftKey: false, rtl: false, expected: { days: 1 }, extend: false },
    { key: 'ArrowLeft', shiftKey: false, rtl: true, expected: { days: 1 }, extend: false },
    { key: 'ArrowDown', shiftKey: false, rtl: false, expected: { days: 7 }, extend: false },
    { key: 'PageUp', shiftKey: false, rtl: false, expected: { months: -1 }, extend: false },
    { key: 'PageDown', shiftKey: true, rtl: false, expected: { years: 1 }, extend: false },
    { key: 'ArrowRight', shiftKey: true, rtl: false, expected: { months: 1 }, extend: false },
    { key: 'ArrowUp', shiftKey: true, rtl: false, expected: { years: -1 }, extend: false },
  ])(
    'moves $expected for $key, Shift $shiftKey, rtl $rtl',
    ({ key, shiftKey, rtl, expected, extend }) => {
      const action = getDayMove(key, shiftKey, { rtl, canExtend: false });
      expect(action).toMatchObject({ move: { by: expected }, extend });
    },
  );

  it('extends a selection that can extend with Shift and an arrow key', () => {
    expect(getDayMove('ArrowRight', true, { rtl: false, canExtend: true })).toEqual({
      move: { by: { days: 1 }, step: { days: 1 } },
      extend: true,
    });
  });

  const ltr = { rtl: false, canExtend: false };

  it.each([
    { name: 'Shift and Home', key: 'Home', shiftKey: true },
    { name: 'Enter', key: 'Enter', shiftKey: false },
    { name: 'a letter', key: 'a', shiftKey: false },
  ])('does not handle $name', ({ key, shiftKey }) => {
    expect(getDayMove(key, shiftKey, ltr)).toBe(null);
  });
});

describe('findTarget in a grid of days', () => {
  // 2026-11-13 is a Friday.
  function options(
    from: string,
    { firstDay = 1, ...rules }: Rules & { firstDay?: DayOfWeek } = {},
  ) {
    const cells = createWeek(startOfWeek(day(from), firstDay)).days;
    return { cells, columns: 7, canFocus: () => true, min: undefined, max: undefined, ...rules };
  }
  const disabled =
    (...dates: string[]) =>
    (date: Temporal.PlainDate) =>
      !dates.includes(date.toString());
  const find = (from: string, by: Temporal.DurationLike, days: number, rules?: Rules) =>
    text(findTarget(day(from), { by, step: { days } }, options(from, rules)));

  it.each([
    { name: 'a day', from: '2026-11-13', duration: { days: 1 }, step: 1, expected: '2026-11-14' },
    {
      name: 'a week',
      from: '2026-11-13',
      duration: { days: -7 },
      step: -7,
      expected: '2026-11-06',
    },
    {
      name: 'the next month',
      from: '2026-11-13',
      duration: { months: 1 },
      step: 1,
      expected: '2026-12-13',
    },
    {
      name: 'a year',
      from: '2026-11-13',
      duration: { years: -1 },
      step: -1,
      expected: '2025-11-13',
    },
  ])('moves $name', ({ from, duration, step, expected }) => {
    expect(find(from, duration, step)).toBe(expected);
  });

  it.each([
    { name: 'January 31 to February 28', from: '2026-01-31', months: 1, expected: '2026-02-28' },
    {
      name: 'March 31 back to February 28',
      from: '2026-03-31',
      months: -1,
      expected: '2026-02-28',
    },
    { name: 'a leap day to the next year', from: '2028-02-29', months: 12, expected: '2029-02-28' },
  ])('moves a month to the last day of a shorter month: $name', ({ from, months, expected }) => {
    expect(find(from, { months }, Math.sign(months))).toBe(expected);
  });

  it.each([
    {
      name: 'a weekend to Monday',
      from: '2026-11-13',
      duration: { days: 1 },
      step: 1,
      expected: '2026-11-16',
    },
    {
      name: 'a weekend back to Friday',
      from: '2026-11-16',
      duration: { days: -1 },
      step: -1,
      expected: '2026-11-13',
    },
    {
      name: 'the same weekday of a week that is off',
      from: '2026-11-10',
      duration: { days: 7 },
      step: 7,
      // 2026-11-17 is off, so the search goes on by a week.
      expected: '2026-11-24',
      off: ['2026-11-17'],
    },
    {
      name: 'a month that lands on a day that is off',
      from: '2026-10-14',
      duration: { months: 1 },
      step: 1,
      expected: '2026-11-17',
      off: ['2026-11-14', '2026-11-15', '2026-11-16'],
    },
  ])('goes on in its direction over days that cannot take focus: $name', (row) => {
    const off = row.off ?? ['2026-11-14', '2026-11-15'];

    expect(find(row.from, row.duration, row.step, { canFocus: disabled(...off) })).toBe(
      row.expected,
    );
  });

  it.each([
    { name: 'before the least day', from: '2026-11-10', days: -1, expected: null },
    { name: 'after the greatest day', from: '2026-11-20', days: 1, expected: null },
    { name: 'inside the limits', from: '2026-11-11', days: 1, expected: '2026-11-12' },
  ])('stops at the limits: $name', ({ from, days, expected }) => {
    const limits = { min: day('2026-11-10'), max: day('2026-11-20') };

    expect(find(from, { days }, days, limits)).toBe(expected);
  });

  it.each([
    {
      name: 'a month back to the least day',
      from: '2026-11-18',
      months: -1,
      expected: '2026-11-10',
    },
    {
      name: 'a month on to the greatest day',
      from: '2026-11-12',
      months: 1,
      expected: '2026-11-20',
    },
  ])('moves to the limit when a move passes it: $name', ({ from, months, expected }) => {
    const limits = { min: day('2026-11-10'), max: day('2026-11-20') };

    expect(find(from, { months }, Math.sign(months), limits)).toBe(expected);
  });

  it('stays when a day that cannot take focus is the limit', () => {
    expect(
      find('2026-11-12', { days: -1 }, -1, {
        min: day('2026-11-10'),
        canFocus: disabled('2026-11-11', '2026-11-10'),
      }),
    ).toBe(null);
  });

  it('stops when no day can take focus', () => {
    expect(find('2026-11-12', { days: 1 }, 1, { canFocus: () => false })).toBe(null);
  });

  describe('the edge of a week', () => {
    const edge = (
      rowEdge: 'start' | 'end',
      from: string,
      rules?: Rules & { firstDay?: DayOfWeek },
    ) => text(findTarget(day(from), { rowEdge }, options(from, rules)));

    // The week of 2026-11-11 is 2026-11-09 to 2026-11-15, with Monday first.
    it.each([
      { name: 'the first day', rowEdge: 'start', expected: '2026-11-09' },
      { name: 'the last day', rowEdge: 'end', expected: '2026-11-15' },
    ] as const)('goes to $name of the week', ({ rowEdge, expected }) => {
      expect(edge(rowEdge, '2026-11-11')).toBe(expected);
    });

    it('goes to the first day of a week that starts on Sunday', () => {
      expect(edge('start', '2026-11-11', { firstDay: 7 })).toBe('2026-11-08');
    });

    it('goes to the day that is nearest to the edge and can take focus', () => {
      const canFocus = disabled('2026-11-09', '2026-11-10', '2026-11-15');

      expect(edge('start', '2026-11-13', { canFocus })).toBe('2026-11-11');
      expect(edge('end', '2026-11-12', { canFocus })).toBe('2026-11-14');
    });

    it('stays on the first day that can take focus', () => {
      expect(edge('start', '2026-11-11', { canFocus: disabled('2026-11-09', '2026-11-10') })).toBe(
        null,
      );
      expect(edge('end', '2026-11-15')).toBe(null);
    });
  });
});

const month = (value: string) => Temporal.PlainYearMonth.from(value);

/** The cell that `key` reaches in a grid that has rows of three cells and pages of 12 years. */
function pressIn(
  unit: 'month' | 'year',
  from: Temporal.PlainYearMonth,
  key: string,
  rules: Rules = {},
) {
  const pageYears = unit === 'month' ? 1 : 12;
  const cells = unit === 'month' ? getMonthCells(from) : getYearCells(from, pageYears);
  const move = getCellMove(key, { rtl: false, unit, columns: 3, pageYears });
  const target =
    move &&
    findTarget(from.toPlainDate({ day: 1 }), move, {
      cells: cells.map((cell) => cell.toPlainDate({ day: 1 })),
      columns: 3,
      canFocus: () => true,
      min: undefined,
      max: undefined,
      ...rules,
    });
  return target?.toPlainYearMonth() ?? null;
}

const pressMonth = (from: string, key: string, rules?: Rules) =>
  pressIn('month', month(from), key, rules)?.toString() ?? null;
const pressYear = (from: string, key: string, rules?: Rules) =>
  pressIn('year', month(from), key, rules)?.toString() ?? null;

describe('getCellMove', () => {
  const months = (by: number, step: number) => ({ by: { months: by }, step: { months: step } });

  it.each([
    { key: 'ArrowRight', rtl: false, expected: months(1, 1) },
    { key: 'ArrowLeft', rtl: false, expected: months(-1, -1) },
    { key: 'ArrowRight', rtl: true, expected: months(-1, -1) },
    { key: 'ArrowLeft', rtl: true, expected: months(1, 1) },
    { key: 'ArrowDown', rtl: false, expected: months(4, 1) },
    { key: 'ArrowUp', rtl: true, expected: months(-4, -1) },
    { key: 'Home', rtl: false, expected: { rowEdge: 'start' } },
    { key: 'End', rtl: true, expected: { rowEdge: 'end' } },
    { key: 'PageDown', rtl: true, expected: { by: { years: 1 }, step: { months: 1 } } },
    { key: 'PageUp', rtl: false, expected: { by: { years: -1 }, step: { months: -1 } } },
    { key: 'a', rtl: false, expected: null },
    { key: 'Tab', rtl: false, expected: null },
  ])('gives $expected for $key, rtl $rtl', ({ key, rtl, expected }) => {
    expect(getCellMove(key, { rtl, unit: 'month', columns: 4, pageYears: 1 })).toEqual(expected);
  });
});

describe('findTarget in a grid of months', () => {
  it.each([
    { name: 'the next month', from: '2026-11', key: 'ArrowRight', expected: '2026-12' },
    { name: 'the next year', from: '2026-12', key: 'ArrowRight', expected: '2027-01' },
    { name: 'the year before', from: '2026-01', key: 'ArrowLeft', expected: '2025-12' },
    { name: 'a row down', from: '2026-11', key: 'ArrowDown', expected: '2027-02' },
    { name: 'a row up', from: '2026-02', key: 'ArrowUp', expected: '2025-11' },
    {
      name: 'the same month a year after',
      from: '2026-05',
      key: 'PageDown',
      expected: '2027-05',
    },
    {
      name: 'the same month a year before',
      from: '2026-05',
      key: 'PageUp',
      expected: '2025-05',
    },
    {
      name: 'the start of the row',
      from: '2026-05',
      key: 'Home',
      expected: '2026-04',
    },
    { name: 'the end of the row', from: '2026-05', key: 'End', expected: '2026-06' },
    {
      name: 'no move from the start of its row',
      from: '2026-04',
      key: 'Home',
      expected: null,
    },
    {
      name: 'no move from the end of its row',
      from: '2026-12',
      key: 'End',
      expected: null,
    },
  ])('gives $name', ({ from, key, expected }) => {
    expect(pressMonth(from, key)).toBe(expected);
  });

  it('ends the last row of a year of 13 months with that month', () => {
    const hebrew = Temporal.PlainYearMonth.from({ year: 5787, month: 11, calendar: 'hebrew' });

    const end = pressIn('month', hebrew, 'End');

    expect(end?.month).toBe(12);
    expect(pressIn('month', end!.add({ months: 1 }), 'Home')).toBeNull();
  });

  it('goes on in the direction of the move to the next month that can take focus', () => {
    const canFocus = (cell: Temporal.PlainDate) =>
      !['2026-12-01', '2027-01-01'].includes(cell.toString());

    expect(pressMonth('2026-11', 'ArrowRight', { canFocus })).toBe('2027-02');
    expect(pressMonth('2027-02', 'ArrowLeft', { canFocus })).toBe('2026-11');
    expect(pressMonth('2026-11', 'PageDown', { canFocus })).toBe('2027-11');
  });

  it('stops the edge of a row at the first month of the row that can take focus', () => {
    const canFocus = (cell: Temporal.PlainDate) => cell.month !== 4;

    expect(pressMonth('2026-06', 'Home', { canFocus })).toBe('2026-05');
  });

  it.each([
    {
      name: 'a move past the last month',
      from: '2026-11',
      key: 'ArrowDown',
      expected: '2026-12',
    },
    { name: 'a move from the last month', from: '2026-12', key: 'ArrowRight', expected: null },
    {
      name: 'a move past the first month',
      from: '2026-03',
      key: 'ArrowUp',
      expected: '2026-02',
    },
    { name: 'a move from the first month', from: '2026-02', key: 'ArrowLeft', expected: null },
  ])('stops at the limits: $name', ({ from, key, expected }) => {
    expect(pressMonth(from, key, { min: day('2026-02-01'), max: day('2026-12-01') })).toBe(
      expected,
    );
  });

  it('gives no target when no month can take focus', () => {
    expect(pressMonth('2026-11', 'ArrowRight', { canFocus: () => false })).toBeNull();
    expect(pressMonth('2026-11', 'PageDown', { canFocus: () => false })).toBeNull();
  });
});

describe('findTarget in a grid of years', () => {
  // The page that holds 2026 has the years 2016 to 2027, in four rows of three.
  it.each([
    { name: 'the next year', from: '2026-01', key: 'ArrowRight', expected: '2027-01' },
    {
      name: 'the first year of the next page',
      from: '2027-01',
      key: 'ArrowRight',
      expected: '2028-01',
    },
    {
      name: 'the last year of the page before',
      from: '2016-01',
      key: 'ArrowLeft',
      expected: '2015-01',
    },
    { name: 'a row down', from: '2026-01', key: 'ArrowDown', expected: '2029-01' },
    {
      name: 'the same place in the next page',
      from: '2026-01',
      key: 'PageDown',
      expected: '2038-01',
    },
    {
      name: 'the same place in the page before',
      from: '2026-01',
      key: 'PageUp',
      expected: '2014-01',
    },
    {
      name: 'the start of the row',
      from: '2026-01',
      key: 'Home',
      expected: '2025-01',
    },
    { name: 'the end of the row', from: '2026-01', key: 'End', expected: '2027-01' },
  ])('gives $name', ({ from, key, expected }) => {
    expect(pressYear(from, key)).toBe(expected);
  });

  it('stops at the year of a limit', () => {
    const limits = { min: day('2020-01-01'), max: day('2030-01-01') };

    expect(pressYear('2021-01', 'ArrowUp', limits)).toBe('2020-01');
    expect(pressYear('2029-01', 'ArrowDown', limits)).toBe('2030-01');
    expect(pressYear('2030-01', 'ArrowRight', limits)).toBeNull();
  });

  it('goes on to the next year that can take focus', () => {
    const canFocus = (cell: Temporal.PlainDate) => cell.year !== 2027 && cell.year !== 2028;

    expect(pressYear('2026-01', 'ArrowRight', { canFocus })).toBe('2029-01');
  });
});
