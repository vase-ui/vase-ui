import { expect, onTestFinished, test } from 'vitest';
import { focusFirst } from './keys';

/** The buttons `a`, `b` and `c`, with the focus on `a`, and a button `outside` them. */
function buttons(inShadowRoot: boolean) {
  const host = document.body.appendChild(document.createElement('div'));
  onTestFinished(() => host.remove());
  const root = inShadowRoot ? host.attachShadow({ mode: 'open' }) : host;
  const [a, b, c, outside] = ['a', 'b', 'c', 'outside'].map((id) => {
    const button = root.appendChild(document.createElement('button'));
    button.id = id;
    return button;
  }) as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
  a.focus();
  return {
    ...{ a, b, c, outside },
    focused: () => (a.getRootNode() as Document | ShadowRoot).activeElement?.id,
  };
}

test.each([
  { from: 'b', event: 'focus', to: 'outside' },
  { from: 'b', event: 'focus', to: 'a' },
  { from: 'a', event: 'blur', to: 'outside' },
  { from: 'b', event: 'focus', to: 'outside', inShadowRoot: true },
] as const)(
  'a listener that moves the focus keeps it, and no later element gets the focus: %o',
  ({ from, event, to, ...options }) => {
    const { focused, ...elements } = buttons('inShadowRoot' in options);
    elements[from].addEventListener(event, () => elements[to].focus(), { once: true });
    expect(focusFirst([elements.b, elements.c])).toBe(elements.b);
    expect(focused()).toBe(to);
  },
);

test('the element that has the focus is the first one that takes it', () => {
  const { a, b, focused } = buttons(false);
  expect(focusFirst([a, b])).toBe(a);
  expect(focused()).toBe('a');
});

test('with no element that takes the focus, the focus stays', () => {
  const { b, c, focused } = buttons(false);
  b.disabled = true;
  c.inert = true;
  expect(focusFirst([b, c])).toBe(undefined);
  expect(focused()).toBe('a');
});
