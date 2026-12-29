import { expect, test } from 'vitest';
import { reactive, readonly, ref } from 'vue';
import { sameIdentity, sameValue } from './values';

const person = { name: 'Ann' };

test('sameIdentity: an object is the same as its reactive proxies, and not as another object with the same contents', () => {
  expect(sameIdentity(person, person)).toBe(true);
  expect(sameIdentity(ref(person).value, person)).toBe(true);
  expect(sameIdentity(person, reactive(person))).toBe(true);
  expect(sameIdentity(readonly(person), reactive(person))).toBe(true);
  expect(sameIdentity({ name: 'Ann' }, person)).toBe(false);
  expect(sameIdentity(reactive({ name: 'Ann' }), reactive(person))).toBe(false);
});

test.each([
  { a: 'fuji', b: 'fuji', same: true },
  { a: Number.NaN, b: Number.NaN, same: true },
  { a: 0, b: -0, same: true },
  { a: 1, b: '1', same: false },
  { a: null, b: undefined, same: false },
])('sameIdentity($a, $b) is $same', ({ a, b, same }) => {
  expect(sameIdentity(a, b)).toBe(same);
});

test.each([
  { a: ['fuji', 'gala'], b: ['gala', 'fuji'], same: true },
  { a: [20, 30], b: [20, 20], same: false },
  { a: [20, 20, 30], b: [20, 30, 30], same: false },
  { a: [Number.NaN], b: [Number.NaN], same: true },
  { a: [1], b: [1, 1], same: false },
  { a: null, b: '', same: true },
  { a: 0, b: '', same: false },
  { a: reactive(person), b: person, same: true },
  { a: [reactive(person)], b: [person], same: true },
  { a: [person], b: [{ name: 'Ann' }], same: false },
])('sameValue($a, $b) is $same', ({ a, b, same }) => {
  expect(sameValue(a, b)).toBe(same);
});
