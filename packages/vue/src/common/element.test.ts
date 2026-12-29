import { expect, inject, test, onTestFinished } from 'vitest';
import { nextTick, reactive } from 'vue';
import { server } from 'vitest/browser';
import ButtonGivenAttributes from '../../test/fixtures/ButtonGivenAttributes.vue';
import ComboboxGivenAttributes from '../../test/fixtures/ComboboxGivenAttributes.vue';
import TabsGivenAttributes from '../../test/fixtures/TabsGivenAttributes.vue';
import { byTestId } from '../../test/page';
import { mount } from '../../test/render';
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

// In Vapor mode, Vue removes the `tabindex`. Chromium then takes the focus from the element, and the
// blur changes the part before Vue ends its update.
test.each([
  { part: 'Button', fixture: ButtonGivenAttributes },
  { part: 'Tabs.Tab', fixture: TabsGivenAttributes },
])(
  '$part: a `tabindex` that the developer removes comes back, also when the blur changes the part',
  async ({ part, fixture }) => {
    const attributes = reactive<Record<string, unknown>>({ tabindex: 5 });
    if (part === 'Button') attributes.onBlur = () => (attributes.disabled = true);
    mount(fixture, { part, shape: 'as', tag: 'div', attributes });
    await nextTick();
    const element = byTestId('part')!;
    element.focus();
    await nextTick();
    expect(document.activeElement).toBe(element);
    delete attributes.tabindex;
    await nextTick();
    expect(element).toHaveAttribute('tabindex', expect.stringMatching(/^(0|-1)$/));
  },
);

// vuejs/core#16900: Vapor writes the value of the part in the same step as the removal, so the part
// keeps the focus. Until Vue has that repair, `useOwnBinding` writes the value after the blur. When
// this test passes, `useOwnBinding` goes. The part binds its `tabindex` by name: `useOwnBinding`
// takes a removed name out of a `v-bind` object, which would take the focus also with the repair.
test(
  'a focused part keeps the focus when the developer removes the `tabindex` that they gave',
  { fails: inject('testParts') === 'vapor' && server.browser === 'chromium' },
  async () => {
    const attributes = reactive<Record<string, unknown>>({ tabindex: 5 });
    mount(ComboboxGivenAttributes, { part: 'Combobox.Chip', shape: 'own', tag: 'div', attributes });
    await nextTick();
    const chip = byTestId('part')!;
    chip.focus();
    await nextTick();
    expect(document.activeElement).toBe(chip);
    delete attributes.tabindex;
    await nextTick();
    expect(document.activeElement).toBe(chip);
  },
);
