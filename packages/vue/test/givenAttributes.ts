import { describe, expect, inject, test } from 'vitest';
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
  /** The part has no `disabled` prop that stops a click. */
  neverDisabled?: boolean;
  /** Enter presses the part through its own key listener. */
  pressedByEnter?: boolean;
  /**
   * The part is in a popup that takes the focus when it has its place. The highlight of an item
   * that a test focuses before that would go.
   */
  popupTakesFocus?: boolean;
}

const SHAPES: PartShape[] = ['own', 'as', 'slot'];

/**
 * Tests how `part` takes the attributes and the listeners of the developer on its own element, on
 * the tag of `as` and in the `element` slot.
 *
 * `fixture` is the name of the SFC `component` of `test/fixtures`. It renders the part in the
 * component `PartInShape`, in the state in which a user can click it, and passes `shape`, `tag` and
 * `attributes`. It calls `onAct` when the part does the action of a click.
 */
export function testGivenAttributes(
  part: string,
  fixture: string,
  component: Component,
  {
    tag = 'div',
    neverDisabled = false,
    pressedByEnter = false,
    popupTakesFocus = false,
  }: PartOptions = {},
) {
  async function mountPart(shape: PartShape, attributes: Attributes, onAct?: () => void) {
    const { unmount } = await waitForLaterMillisecond(async () => {
      const mounted = mount(component, { part, shape, tag, attributes, onAct });
      await waitFor(() => expect(byTestId('part')?.checkVisibility()).toBe(true));
      if (popupTakesFocus) {
        await waitFor(() => expect(document.activeElement).not.toBe(document.body));
      }
      await nextTick();
      return mounted;
    });
    return { element: byTestId('part')!, unmount };
  }

  describe(`the attributes of the developer on ${part}`, () => {
    test('the own element, the tag of `as` and the `element` slot have the same attributes', async () => {
      const read = async (shape: PartShape) => {
        const { element, unmount } = await mountPart(shape, { id: 'part', title: 'Given' });
        const attributes = attributesOf(element);
        unmount();
        return attributes;
      };
      const own = await read('own');
      expect(own).toMatchObject({ id: 'part', title: 'Given' });
      expect(await read('as')).toEqual(own);
      expect(await read('slot')).toEqual(own);
    });

    describe.each(SHAPES)('%s', (shape) => {
      test('an attribute and a listener that come after the mount reach the same element, and the attributes of the part come back', async () => {
        const attributes = reactive<Attributes>({});
        const { element } = await mountPart(shape, attributes);
        element.focus();
        await nextTick();
        const before = attributesOf(element);
        const given: Attributes = { title: 'late' };
        for (const name of ownNames(element)) given[name] = name === 'tabindex' ? '5' : 'late';
        const events: string[] = [];
        Object.assign(attributes, given, { onAuxclick: () => events.push('auxclick') });
        await nextTick();
        expect(byTestId('part')).toBe(element);
        expect(document.activeElement).toBe(element);
        expect(attributesOf(element)).toEqual({ ...before, ...given });
        element.dispatchEvent(new MouseEvent('auxclick'));
        expect(events).toEqual(['auxclick']);
        for (const name of Object.keys(attributes)) delete attributes[name];
        await nextTick();
        expect(byTestId('part')).toBe(element);
        expect(attributesOf(element)).toEqual(before);
        element.dispatchEvent(new MouseEvent('auxclick'));
        expect(events).toEqual(['auxclick']);
      });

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

      // In Vapor mode, Vue removes the attribute, and the part then writes its own value again
      // (`useOwnBinding`). Chromium takes the focus from an element that has no `tabindex`.
      const losesFocus =
        inject('testParts') === 'vapor' && server.browser === 'chromium' && shape !== 'slot';
      test(
        'the part keeps the focus when the developer removes a `tabindex`',
        { fails: losesFocus },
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

      test('a class and a style join those of the part', async () => {
        const attributes = reactive<Attributes>({});
        const { element } = await mountPart(shape, attributes);
        const classes = [...element.classList];
        const style = element.style.cssText;
        Object.assign(attributes, { class: 'late', style: 'outline-color: red' });
        await nextTick();
        expect(byTestId('part')).toBe(element);
        expect([...element.classList]).toEqual([...classes, 'late']);
        expect(element.style.cssText).toBe(`${style} outline-color: red;`.trim());
        for (const name of ['class', 'style']) delete attributes[name];
        await nextTick();
        expect([...element.classList]).toEqual(classes);
        expect(element.style.cssText).toBe(style);
      });

      test('the value of the developer wins, `undefined` too', async () => {
        const plain = await mountPart(shape, {});
        plain.element.focus();
        await nextTick();
        const names = ownNames(plain.element);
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

      test('each click listener runs once, after the action of the part', async () => {
        const log: string[] = [];
        const onClick = [() => log.push('first'), () => log.push('second')];
        const { element } = await mountPart(shape, { onClick }, () => log.push('action'));
        element.click();
        expect(log).toEqual(['action', 'first', 'second']);
      });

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

      test.skipIf(neverDisabled)('no click listener runs while the part is disabled', async () => {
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
      });

      test.runIf(pressedByEnter)(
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

      test('the server HTML has the values of the developer, and it hydrates with no message', async () => {
        const attributes = { class: 'given', role: 'treeitem', 'data-given': 'yes' };
        const props = { part, shape, tag, attributes };
        const root = await renderOnServer(fixture, props);
        hydrate(component, props, root);
        await waitFor(() => expect(byTestId('part')?.checkVisibility()).toBe(true));
        const element = byTestId('part')!;
        expect(element).toHaveAttribute('role', 'treeitem');
        expect(element).toHaveAttribute('data-given', 'yes');
        expect(element).toHaveClass('given');
      });
    });
  });
}

function attributesOf(element: Element): Record<string, string> {
  return Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value]));
}

/** The attributes that the part writes itself. A class and a style join, and `id` can be a prop. */
function ownNames(element: Element) {
  const others = ['data-testid', 'id', 'class', 'style'];
  return Object.keys(attributesOf(element)).filter((name) => !others.includes(name));
}
