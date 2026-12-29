import { toRaw } from 'vue';

/**
 * Two values of the developer are the same value. `ref()` and `reactive()` wrap an object in a
 * proxy, so a model can give the proxy of the value of its item. An object and its proxy are the
 * same.
 */
// A caller compares a comparer with this function by identity, so do not wrap it. The compare runs
// for each item of a list, so a primitive value skips `toRaw`, which is slow.
export const sameIdentity = (a: unknown, b: unknown) =>
  a === b || (typeof a === 'object' ? toRaw(a) === toRaw(b) : Number.isNaN(a) && Number.isNaN(b));

/**
 * Two values are the same. Two arrays are the same when each item is in both the same number of
 * times, in any order. No value (`null` or `undefined`) and an empty text are the same.
 */
export function sameValue(a: unknown, b: unknown) {
  if (Array.isArray(a) && Array.isArray(b)) {
    const count = (list: unknown[], item: unknown) =>
      list.filter((other) => sameIdentity(other, item)).length;
    return a.length === b.length && a.every((item) => count(a, item) === count(b, item));
  }
  return sameIdentity(a ?? '', b ?? '');
}
