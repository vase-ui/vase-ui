import { expect, test, onTestFinished } from 'vitest';
import { firstShown, inDocumentOrder } from './element';

function tree() {
  const page = document.createElement('div');
  page.innerHTML =
    '<p id="before"></p><div id="root"><p id="a"></p><p id="b"><span id="c"></span></p></div><p id="after"></p>';
  document.body.append(page);
  onTestFinished(() => page.remove());
  return {
    root: page.querySelector<HTMLElement>('#root')!,
    byId: (id: string) => page.querySelector(`#${id}`)!,
  };
}

test('gives the order of the document, also for an element outside the root', () => {
  const { root, byId } = tree();
  expect(inDocumentOrder(['c', 'a', 'b'], byId, root)).toEqual(['a', 'b', 'c']);
  expect(inDocumentOrder(['after', 'c', 'before'], byId, root)).toEqual(['before', 'c', 'after']);
});

test.each([
  { name: 'an element with `display: none`', hide: { a: 'display: none' }, first: 'b' },
  { name: 'an element with `visibility: hidden`', hide: { a: 'visibility: hidden' }, first: 'b' },
  { name: 'an element in a hidden element', hide: { a: 'display: none', b: 'display: none' } },
])('the first shown element is after $name, also in a hidden root', ({ hide, first = 'd' }) => {
  const { root, byId } = tree();
  root.insertAdjacentHTML('beforeend', '<p id="d"></p>');
  for (const [id, style] of Object.entries(hide)) byId(id).setAttribute('style', style);
  const ids = first === 'd' ? ['a', 'c', 'd'] : ['a', 'b', 'd'];
  expect(firstShown(ids, byId, root)).toBe(first);
  root.style.display = 'none';
  expect(firstShown(ids, byId, root)).toBe(first);
});

test('with no shown element, the first shown element is the first one', () => {
  const { root, byId } = tree();
  root.style.visibility = 'hidden';
  expect(firstShown(['a', 'b'], byId, root)).toBe('a');
  root.style.cssText = '';
  for (const id of ['a', 'b']) byId(id).setAttribute('style', 'display: none');
  expect(firstShown(['a', 'b'], byId, root)).toBe('a');
  expect(firstShown([], byId, root)).toBe(undefined);
});
