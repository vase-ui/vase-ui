import { expect, test } from 'vitest';
import { register } from './registry';

test('the removal of `register` removes its item one time, and a second call removes nothing', () => {
  const list = ['a'];
  const remove = register(list, 'b');
  register(list, 'c');
  expect(list).toEqual(['a', 'b', 'c']);
  remove();
  remove();
  expect(list).toEqual(['a', 'c']);
});
