import { expect, it } from 'vitest';
import { createCommentVNode, Fragment, h } from 'vue';

let collectionError: unknown;
try {
  h(Fragment, [undefined]);
} catch (error) {
  collectionError = error;
}

it('rejects an empty Fragment child during test collection', () => {
  expect(collectionError).toMatchObject({
    message: expect.stringContaining('A Fragment has an empty child'),
  });
});

it.each([
  { name: 'null', child: null },
  { name: 'undefined', child: undefined },
  { name: 'false', child: false },
  { name: 'true', child: true },
])('rejects a Fragment with $name as a child', ({ child }) => {
  expect(() => h(Fragment, [h('span'), child])).toThrow('A Fragment has an empty child');
});

it('accepts a comment vnode for an empty branch of a Fragment', () => {
  const children = [h('span'), createCommentVNode()];
  expect(h(Fragment, children).children).toEqual(children);
});
