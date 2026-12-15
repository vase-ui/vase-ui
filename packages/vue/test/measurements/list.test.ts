import { expect, test } from 'vitest';
import { nextTick } from 'vue';
import ListMoves from '../fixtures/ListMoves.vue';
import { mount } from '../render';

test('a named field hides a property or a method of its form', () => {
  const form = document.createElement('form');
  for (const name of ['nodeType', 'getElementsByTagName']) {
    const field = form.appendChild(document.createElement('input'));
    field.type = 'hidden';
    field.name = name;
    expect(form[name]).toBe(field);
  }
});

test('a keyed reorder and a Teleport move the same elements within and outside the list', async () => {
  const { root, exposed } = mount(ListMoves);
  const list = root.querySelector('[data-list]')!;
  const group = list.querySelector('section')!;
  const before = [...group.children];
  exposed.names = ['c', 'a', 'b'];
  await nextTick();
  expect([...group.children].map((element) => before.indexOf(element))).toEqual([2, 0, 1]);

  const removed: Node[] = [];
  const observer = new MutationObserver((records) => {
    for (const record of records) removed.push(...record.removedNodes);
  });
  observer.observe(list, { childList: true, subtree: true });
  exposed.outside = true;
  await nextTick();
  observer.disconnect();
  expect(removed).toContain(before[0]);
  expect(root.querySelector('#before-list')?.firstElementChild).toBe(before[2]);
});
