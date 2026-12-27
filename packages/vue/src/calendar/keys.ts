import { compareDates, isSameDay } from '../common/date-time/temporal';

/**
 * A move of the focus by a key in a grid: to an edge of the row, or by a duration. A cell is a day,
 * or the first day of a month or of a year. `step` goes on to the next cell that can take the focus,
 * in the direction of the move.
 */
export type GridMove =
  { rowEdge: 'start' | 'end' } | { by: Temporal.DurationLike; step: Temporal.DurationLike };

/**
 * The move of a key in a grid of days, and whether it extends the selection, or `null` for a key
 * that the grid does not handle. Shift with an arrow key extends a selection that can extend, and
 * else moves a month (left and right) or a year (up and down). Left and right swap in `rtl`.
 */
export function getDayMove(
  key: string,
  shiftKey: boolean,
  { rtl, canExtend }: { rtl: boolean; canExtend: boolean },
): { move: GridMove; extend: boolean } | null {
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowRight': {
      const amount = (key === 'ArrowRight') !== rtl ? 1 : -1;
      const step = { days: amount };
      return shiftKey && !canExtend
        ? { move: { by: { months: amount }, step }, extend: false }
        : { move: { by: step, step }, extend: shiftKey };
    }
    case 'ArrowUp':
    case 'ArrowDown': {
      const amount = key === 'ArrowDown' ? 1 : -1;
      const week = { days: amount * 7 };
      return shiftKey && !canExtend
        ? { move: { by: { years: amount }, step: { days: amount } }, extend: false }
        : { move: { by: week, step: week }, extend: shiftKey };
    }
    case 'PageUp':
    case 'PageDown': {
      const amount = key === 'PageDown' ? 1 : -1;
      return {
        move: { by: shiftKey ? { years: amount } : { months: amount }, step: { days: amount } },
        extend: false,
      };
    }
    case 'Home':
    case 'End':
      return shiftKey
        ? null
        : { move: { rowEdge: key === 'Home' ? 'start' : 'end' }, extend: false };
    default:
      return null;
  }
}

/**
 * The move of a key in a grid of months or years, or `null` for a key that the grid does not
 * handle. A page has `pageYears` years: a grid of months shows the months of one year.
 */
export function getCellMove(
  key: string,
  {
    rtl,
    unit,
    columns,
    pageYears,
  }: { rtl: boolean; unit: 'month' | 'year'; columns: number; pageYears: number },
): GridMove | null {
  const cells = (count: number) => (unit === 'month' ? { months: count } : { years: count });
  const horizontal = rtl ? -1 : 1;
  switch (key) {
    case 'ArrowLeft':
      return { by: cells(-horizontal), step: cells(-horizontal) };
    case 'ArrowRight':
      return { by: cells(horizontal), step: cells(horizontal) };
    case 'ArrowUp':
      return { by: cells(-columns), step: cells(-1) };
    case 'ArrowDown':
      return { by: cells(columns), step: cells(1) };
    case 'Home':
      return { rowEdge: 'start' };
    case 'End':
      return { rowEdge: 'end' };
    case 'PageUp':
      return { by: { years: -pageYears }, step: cells(-1) };
    case 'PageDown':
      return { by: { years: pageYears }, step: cells(1) };
    default:
      return null;
  }
}

// A rule that disables each cell stops the search. For days, that is after one year.
const MAX_STEPS = 366;

/**
 * The cell that a move reaches, or `null` when the focus stays. The move never stops on a cell that
 * cannot take the focus: it goes on in its direction, and it stops at `min` and `max`. A move to an
 * edge of the row stops at the first cell from that edge that can take the focus. `cells` are the
 * cells of the grid that holds `from`, in rows of `columns` cells.
 */
export function findTarget(
  from: Temporal.PlainDate,
  move: GridMove,
  {
    cells,
    columns,
    canFocus,
    min,
    max,
  }: {
    cells: readonly Temporal.PlainDate[];
    columns: number;
    canFocus: (cell: Temporal.PlainDate) => boolean;
    min: Temporal.PlainDate | undefined;
    max: Temporal.PlainDate | undefined;
  },
): Temporal.PlainDate | null {
  if ('rowEdge' in move) {
    const index = cells.findIndex((cell) => isSameDay(cell, from));
    const rowStart = index - (index % columns);
    const target =
      move.rowEdge === 'start'
        ? cells.slice(rowStart, index).find(canFocus)
        : cells.slice(index + 1, rowStart + columns).findLast(canFocus);
    return target ?? null;
  }
  const direction = Temporal.Duration.from(move.step).sign;
  const limit = direction < 0 ? min : max;
  let candidate = from.add(move.by);
  if (min && compareDates(candidate, min) < 0) candidate = min;
  if (max && compareDates(candidate, max) > 0) candidate = max;
  for (let attempt = 0; attempt < MAX_STEPS; attempt += 1) {
    if (canFocus(candidate)) return isSameDay(candidate, from) ? null : candidate;
    candidate = candidate.add(move.step);
    if (limit && compareDates(candidate, limit) * direction > 0) return null;
  }
  return null;
}
