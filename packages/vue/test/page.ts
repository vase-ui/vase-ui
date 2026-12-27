import { afterEach, expect } from 'vitest';
import { clientCenter } from './pointer';
import { waitFor } from './waitFor';

/** The element of the page with this test id, or `null`. */
export function byTestId(id: string) {
  return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

/** `byTestId` for an element that is there. The type has no `null`, and no check runs. */
export function existingByTestId(id: string) {
  return byTestId(id)!;
}

/** The element of the page with this id, for one that is there. No check runs. */
export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

/** The id of the element that has the focus, or its tag name when it has no id. */
export function activeId() {
  return document.activeElement?.id || document.activeElement?.localName;
}

/** The center of `element` in client coordinates, as a point of `userEvent.pointer`. */
export function centerOf(element: Element) {
  const { clientX, clientY } = clientCenter(element);
  return { x: clientX, y: clientY };
}

/** Waits until `popup` gives an element, and returns it. */
export async function opened<T extends Element>(popup: () => T | null) {
  await waitFor(() => expect(popup()).not.toBe(null));
  return popup()!;
}

/** Waits until `popup` gives `null`. */
export async function closed(popup: () => Element | null) {
  await waitFor(() => expect(popup()).toBe(null));
}

/** The `<div>` of the last `html` of the test. */
export let root: HTMLElement | undefined;

/** Puts `markup` in a new `<div>` of `<body>`. The `<div>` of the last call goes after the test. */
export function html(markup: string) {
  root = document.body.appendChild(document.createElement('div'));
  root.innerHTML = markup;
  return root;
}

afterEach(() => {
  root?.remove();
  root = undefined;
});
