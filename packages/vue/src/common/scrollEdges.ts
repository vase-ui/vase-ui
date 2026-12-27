import { clamp } from './clamp';

export const SCROLL_EDGE_TOLERANCE_PX = 1;

export function getMaxScrollOffset(scrollSize: number, clientSize: number) {
  return Math.max(0, scrollSize - clientSize);
}

/** The offset in the range 0 to `max`. Near an end, it is that end. */
export function normalizeScrollOffset(value: number, max: number) {
  const start = clamp(value, 0, max);
  const end = Math.max(0, max - start);
  if (Math.min(start, end) > SCROLL_EDGE_TOLERANCE_PX) return start;
  return start <= end ? 0 : max;
}
