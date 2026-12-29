import { describe, expect, inject, onTestFinished, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { nextTick, reactive, type Component } from 'vue';
import type { PartShape } from './fixtures/partShape';
import { byTestId } from './page';
import { hydrate, mount, renderOnServer } from './render';
import { waitForLaterMillisecond } from './wait';
import { waitFor } from './waitFor';

type Attributes = Record<string, unknown>;

interface PartOptions {
  /** The tag of the own element of the part. The default is `div`. */
  tag?: string;
  /** The part takes no `as`, as a native form control. */
  noAs?: boolean;
  /**
   * The attributes that the cases do not give after the mount: the part has a prop of the name, the
   * browser acts on the value, such as the `type` of an `<input>`, or a script of the part writes
   * the `style`, which Vue removes with the last style of the developer.
   */
  notGiven?: readonly string[];
  /**
   * The part is in a popup that takes the focus when it has its place. The highlight of an item
   * that a test focuses before that would go.
   */
  popupTakesFocus?: boolean;
  /**
   * The part takes the focus and does an action. The cases of its focus and of its listeners then
   * run too. One part of each kind needs them.
   */
  acts?: {
    /** A click does no action, such as on a handle that the user drags. */
    noClick?: boolean;
    /** The part has no `disabled` prop that stops a click. */
    neverDisabled?: boolean;
    /** Enter presses the part through its own key listener. */
    pressedByEnter?: boolean;
  };
}

/**
 * Tests how `part` takes the attributes and the listeners of the developer on its own element, on
 * the tag of `as` and in the `element` slot.
 *
 * `fixture` is the name of the SFC `component` of `test/fixtures`. It has the props
 * `GivenAttributesProps`, and renders the part visible in the component `PartInShape`. For a part
 * that `acts`, a user can click the part, and the fixture calls `onAct` when the part does the
 * action of the click.
 */
export function testGivenAttributes(
  part: string,
  fixture: string,
  component: Component,
  { tag = 'div', noAs = false, notGiven = [], popupTakesFocus = false, acts }: PartOptions = {},
) {
  const shapes: PartShape[] = noAs ? ['own', 'slot'] : ['own', 'as', 'slot'];

  async function mountPart(shape: PartShape, attributes: Attributes, onAct?: () => void) {
    const { unmount } = await waitForLaterMillisecond(async () => {
      const mounted = mount(component, { part, shape, tag, attributes, onAct });
      // A popup has the opacity 0 until it has its place.
      await waitFor(() =>
        expect(byTestId('part')?.checkVisibility({ opacityProperty: true })).toBe(true),
      );
      if (popupTakesFocus) {
        await waitFor(() => expect(document.activeElement).not.toBe(document.body));
      }
      await nextTick();
      return mounted;
    });
    return { element: byTestId('part')!, unmount };
  }

  /** The attributes that the part writes itself. A class and a style join, and `id` can be a prop. */
  function ownNames(element: HTMLElement) {
    const others = ['data-testid', 'id', 'class', 'style', ...notGiven];
    return Object.keys(attributesOf(element)).filter((name) => !others.includes(name));
  }

  describe(`the attributes of the developer on ${part}`, () => {
    test('each shape of the element has the same attributes and listeners', async () => {
      const listeners = recordListeners();
      const read = async (shape: PartShape) => {
        const { element, unmount } = await mountPart(shape, { id: 'part', title: 'Given' });
        const result = { attributes: attributesOf(element), listeners: listeners.of(element) };
        unmount();
        return result;
      };
      const own = await read('own');
      expect(own.attributes).toMatchObject({ id: 'part', title: 'Given' });
      for (const shape of shapes.slice(1)) expect(await read(shape), shape).toEqual(own);
    });

    describe.each(shapes)('%s', (shape) => {
      test('what comes after the mount reaches the same element, and the attributes of the part come back', async () => {
        const attributes = reactive<Attributes>({});
        const { element } = await mountPart(shape, attributes);
        // The focus can give a part more attributes, such as those of a highlight.
        if (acts) element.focus();
        await nextTick();
        const focused = document.activeElement;
        const before = attributesOf(element);
        const style = notGiven.includes('style') ? '' : 'outline-color: red;';
        const given: Attributes = { title: 'late', class: 'late', ...(style && { style }) };
        for (const name of ownNames(element)) given[name] = name === 'tabindex' ? '5' : 'late';
        const events: string[] = [];
        Object.assign(attributes, given, { onAuxclick: () => events.push('auxclick') });
        await nextTick();
        expect(byTestId('part')).toBe(element);
        expect(document.activeElement).toBe(focused);
        expect(attributesOf(element)).toEqual({
          ...before,
          ...given,
          class: `${before.class} late`.trim(),
          style: sortedStyle(`${before.style}; ${style}`),
        });
        element.dispatchEvent(new MouseEvent('auxclick'));
        expect(events).toEqual(['auxclick']);
        for (const name of Object.keys(attributes)) delete attributes[name];
        await nextTick();
        expect(byTestId('part')).toBe(element);
        expect(attributesOf(element)).toEqual(before);
        element.dispatchEvent(new MouseEvent('auxclick'));
        expect(events).toEqual(['auxclick']);
      });

      test('the server HTML has the values of the developer, and it hydrates with no message', async () => {
        const attributes = { class: 'given', role: 'treeitem', 'data-given': 'yes' };
        const props = { part, shape, tag, attributes };
        const root = await renderOnServer(fixture, props);
        // A part in a popup is not in the server HTML.
        const onServer = byTestId('part');
        const before = onServer && writtenAttributes(onServer);
        hydrate(component, props, root);
        // Vue writes each attribute that the template names, also a value that waits for the mount.
        if (before) expect(writtenAttributes(onServer)).toMatchObject(before);
        await waitFor(() => expect(byTestId('part')?.checkVisibility()).toBe(true));
        const element = byTestId('part')!;
        expect(element).toHaveAttribute('role', 'treeitem');
        expect(element).toHaveAttribute('data-given', 'yes');
        expect(element).toHaveClass('given');
      });

      if (!acts) return;

      test('the attributes of the part come back when the developer removes those of the mount', async () => {
        const plain = await mountPart(shape, { id: 'part' });
        const before = attributesOf(plain.element);
        const names = ownNames(plain.element);
        plain.unmount();
        const attributes = reactive<Attributes>({ id: 'part' });
        for (const name of names) attributes[name] = 'given';
        const { element } = await mountPart(shape, attributes);
        expect(attributesOf(element)).not.toEqual(before);
        for (const name of names) delete attributes[name];
        await nextTick();
        expect(attributesOf(element)).toEqual(before);
      });

      // In Vapor mode, Vue removes the attribute. A part that binds each attribute then writes its own
      // value again (`useOwnBinding`). Chromium takes the focus from an element that has no
      // `tabindex`, and not from a native control.
      const canLoseFocus =
        inject('testParts') === 'vapor' &&
        server.browser === 'chromium' &&
        shape !== 'slot' &&
        !['button', 'input'].includes(tag);
      test.skipIf(canLoseFocus)(
        'the part keeps the focus when the developer removes a `tabindex`',
        async () => {
          const attributes = reactive<Attributes>({ tabindex: 5 });
          const { element } = await mountPart(shape, attributes);
          element.focus();
          expect(document.activeElement).toBe(element);
          delete attributes.tabindex;
          await nextTick();
          expect(document.activeElement).toBe(element);
        },
      );

      test('the value of the developer wins, `undefined` too', async () => {
        const plain = await mountPart(shape, {});
        plain.element.focus();
        await nextTick();
        const names = [...new Set([...ownNames(plain.element), 'tabindex'])];
        plain.unmount();
        const given = Object.fromEntries(
          names.map((name, index) => [name, index % 2 === 0 ? undefined : 'given']),
        );
        const { element } = await mountPart(shape, { ...given, tabindex: 5 });
        const expected = Object.fromEntries(
          Object.entries({ ...given, tabindex: '5' }).filter(([, value]) => value !== undefined),
        );
        const read = () =>
          Object.fromEntries(
            Object.entries(attributesOf(element)).filter(([name]) => names.includes(name)),
          );
        expect(read()).toEqual(expected);
        element.focus();
        await nextTick();
        expect(read()).toEqual(expected);
      });

      test.skipIf(acts.noClick)(
        'each click listener runs once, after the action of the part',
        async () => {
          const log: string[] = [];
          const onClick = [() => log.push('first'), () => log.push('second')];
          const { element } = await mountPart(shape, { onClick }, () => log.push('action'));
          element.click();
          expect(log).toEqual(['action', 'first', 'second']);
        },
      );

      test('a listener gets the page as it was before the event', async () => {
        const seen: Record<string, string[]> = {};
        const see = (event: Event) => (seen[event.type] ??= []).push(document.body.innerHTML);
        const { element } = await mountPart(shape, {
          onPointermove: see,
          onFocus: see,
          onClick: see,
        });
        for (const type of ['pointermove', 'focus', 'click']) {
          element.addEventListener(type, see, { capture: true, once: true });
        }
        await userEvent.click(element);
        // A part that leaves the focus in an input gets no focus.
        expect(Object.keys(seen)).toEqual(expect.arrayContaining(['pointermove', 'click']));
        for (const [type, [before, given]] of Object.entries(seen)) {
          expect(given, type).toBe(before);
        }
      });

      test.skipIf(acts.neverDisabled || acts.noClick)(
        'no click listener runs while the part is disabled',
        async () => {
          const log: string[] = [];
          const attributes = reactive<Attributes>({
            disabled: true,
            onClick: () => log.push('early'),
          });
          const { element } = await mountPart(shape, attributes, () => log.push('action'));
          element.click();
          attributes.onClick = () => log.push('late');
          await nextTick();
          element.click();
          expect(log).toEqual([]);
          attributes.disabled = false;
          await nextTick();
          element.click();
          expect(log).toEqual(['action', 'late']);
        },
      );

      test.runIf(acts.pressedByEnter)(
        'a key listener gets the key before the part presses itself',
        async () => {
          const log: string[] = [];
          const attributes = reactive<Attributes>({});
          const { element } = await mountPart(shape, attributes, () => log.push('action'));
          await waitForLaterMillisecond(() => {
            attributes.onKeydown = (event: KeyboardEvent) => {
              log.push(`${event.key} ${event.defaultPrevented}`);
              event.preventDefault();
            };
            return nextTick();
          });
          const press = () =>
            element.dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
            );
          press();
          press();
          expect(log).toEqual(['Enter false', 'Enter false']);
          delete attributes.onKeydown;
          await nextTick();
          press();
          expect(log).toEqual(['Enter false', 'Enter false', 'action']);
        },
      );
    });
  });
}

/**
 * Records the listeners that the elements of the page get in the test. A native button has its own
 * keys, so the key listeners of `useButton` on it do nothing, and they do not count.
 */
function recordListeners() {
  const added = vi.spyOn(EventTarget.prototype, 'addEventListener');
  const removed = vi.spyOn(EventTarget.prototype, 'removeEventListener');
  onTestFinished(() => [added, removed].forEach((spy) => spy.mockRestore()));
  const typesOf = ({ mock }: typeof added | typeof removed, element: Element) =>
    mock.calls
      .filter((_, call) => mock.contexts[call] === element)
      .map(([type, , options]) => {
        const capture = typeof options === 'object' ? options.capture : options;
        return capture ? `${type} capture` : type;
      });
  return {
    /** The event of each listener that `element` has. */
    of(element: Element) {
      const types = typesOf(added, element);
      for (const type of typesOf(removed, element)) {
        const index = types.indexOf(type);
        if (index !== -1) types.splice(index, 1);
      }
      const idle = element.localName === 'button' ? ['keydown capture', 'keyup capture'] : [];
      return [...new Set(types)].filter((type) => !idle.includes(type)).sort();
    },
  };
}

/** The attributes of `element`. `class` and `style` are there also with no value. */
function attributesOf(element: HTMLElement): Record<string, string> {
  return {
    ...writtenAttributes(element),
    class: element.getAttribute('class') ?? '',
    style: sortedStyle(element.style.cssText),
  };
}

function writtenAttributes(element: HTMLElement): Record<string, string> {
  return Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value]));
}

/** The browser moves a declaration that is written again, so the order is not compared. */
function sortedStyle(style: string) {
  return style.split(/;\s*/).filter(Boolean).sort().join('; ');
}
