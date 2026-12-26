import { clamp } from '../common/clamp';

// The start of a step can have the binary noise of a calculation: 0.1 * 3 is 0.30000000000000004.
// A step removes less than this part of its amount, and less than this number, so that it keeps the
// digits that a user typed.
const noise = 1e-10;

export interface Step {
  direction: 1 | -1;
  amount: number;
  /** The number of steps of `amount`. */
  count: number;
  /** The amount is the small step, so a snap goes to the nearest multiple. */
  small: boolean;
}

export interface StepLimits {
  /** The result is a multiple of the amount, counted from `min`, or from 0 with no `min`. */
  snap: boolean;
  min: number | undefined;
  max: number | undefined;
  /** Rounds the result as the format does. */
  round(value: number): number;
}

/**
 * The value after a step from `from`. A snap comes before the range, so that a bound that is not
 * a multiple of the amount is in reach.
 */
export function stepValue(from: number, step: Step, limits: StepLimits) {
  return roundInRange(move(from, step, limits), limits);
}

/** Adds the numbers as decimals, because a binary sum can be a little below the next multiple. */
function move(from: number, step: Step, limits: StepLimits) {
  const amount = step.direction * step.amount;
  const base = limits.min ?? 0;
  if (![from, amount, base].every(Number.isFinite)) return from + amount * step.count;

  const origin = withoutNoise(from, noise * Math.min(1, Math.abs(amount)));
  const places = Math.max(...[origin, amount, base].map(placesOf)) + placesOf(noise);
  const change = toUnits(amount, places);
  const target = toUnits(origin, places) + change * BigInt(step.count);
  if (!limits.snap || amount === 0) return fromUnits(target, places);

  // The multiple in the cell where the target is, or the nearest one, in the direction of the step.
  const direction = change < 0n ? -1n : 1n;
  const size = change * direction;
  const one = toUnits(1, places);
  const tolerance = (size < one ? size : one) / toUnits(1, placesOf(noise));
  const start = toUnits(base, places);
  const distance = (target - start) * direction + tolerance + (step.small ? size / 2n : 0n);
  const rest = ((distance % size) + size) % size;
  return fromUnits(start + (distance - rest) * direction, places);
}

/**
 * The value in the range, rounded as the format rounds it. The value goes into the range before
 * the rounding, so that it shows a number of the range, and after it, because a rounding can move
 * it out again.
 */
export function roundInRange(
  value: number,
  limits: Pick<StepLimits, 'min' | 'max' | 'round'>,
): number {
  const { min, max } = limits;
  return intoRange(limits.round(intoRange(value, min, max)), min, max);
}

export function intoRange(value: number, min: number | undefined, max: number | undefined) {
  return clamp(value, min ?? -Infinity, max ?? Infinity);
}

/** The number with 15 significant digits, if that moves it by one unit of its last place or less. */
function withoutNoise(value: number, limit: number) {
  const clean = Number(value.toPrecision(15));
  const lastPlace = Number.EPSILON * Math.max(1, Math.abs(value));
  return Math.abs(clean - value) <= Math.min(lastPlace, limit) ? clean : value;
}

/** The number of decimal places in the text of a number. */
function placesOf(value: number) {
  const [coefficient = '', exponent = '0'] = String(value).split('e');
  const [, fraction = ''] = coefficient.split('.');
  return Math.max(fraction.length - Number(exponent), 0);
}

/** The number as a count of the unit in the last of `places` decimal places. */
function toUnits(value: number, places: number) {
  const [coefficient = '', exponent = '0'] = String(value).split('e');
  const [integer = '', fraction = ''] = coefficient.split('.');
  return BigInt(integer + fraction) * 10n ** BigInt(places + Number(exponent) - fraction.length);
}

function fromUnits(units: bigint, places: number) {
  return Number(`${units}e-${places}`);
}
