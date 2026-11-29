import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { hide as nativeHide } from '@floating-ui/vue';
import type { MiddlewareState, Rect, SideObject } from '@floating-ui/vue';
import { nextTick, reactive } from 'vue';
import { Menu } from '@vase-ui/vue/menu';
import { Popover } from '@vase-ui/vue/popover';
import { PreviewCard } from '@vase-ui/vue/preview-card';
import { Tooltip } from '@vase-ui/vue/tooltip';
import { addReducedMotionRule, nextEvent } from '../../test/animation';
import AutocompleteParts from '../../test/fixtures/AutocompleteParts.vue';
import ComboboxStatic from '../../test/fixtures/ComboboxStatic.vue';
import MenuParts from '../../test/fixtures/MenuParts.vue';
import PopoverParts from '../../test/fixtures/PopoverParts.vue';
import PopoverPlaceWithFocus from '../../test/fixtures/PopoverPlaceWithFocus.vue';
import PopupFirstPlace from '../../test/fixtures/PopupFirstPlace.vue';
import PreviewCardLinks from '../../test/fixtures/PreviewCardLinks.vue';
import type { PopupContentReading } from '../../test/fixtures/popupContent';
import SelectParts from '../../test/fixtures/SelectParts.vue';
import TooltipParts from '../../test/fixtures/TooltipParts.vue';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';
import { linesOf } from '../preview-card/line';
import { hide } from './placement';

const floatingRect: Rect = { x: 0, y: 0, width: 5, height: 5 };

function createState(reference: Rect, overflow: SideObject): MiddlewareState {
  const referenceElement = document.createElement('button');
  const positionerElement = document.createElement('div');

  return {
    x: 0,
    y: 0,
    initialPlacement: 'bottom',
    placement: 'bottom',
    strategy: 'absolute',
    middlewareData: {},
    elements: {
      reference: referenceElement,
      floating: positionerElement,
    },
    rects: {
      reference,
      floating: floatingRect,
    },
    platform: {
      detectOverflow: vi.fn(() => Promise.resolve(overflow)),
      getElementRects: vi.fn(() => Promise.resolve({ reference, floating: floatingRect })),
      getClippingRect: vi.fn(() => Promise.resolve(reference)),
      getDimensions: vi.fn(() => Promise.resolve({ width: 5, height: 5 })),
    },
  };
}

describe('hide', () => {
  it.each([
    [{ top: 19, right: 9, bottom: 19, left: 9 }, false],
    [{ top: 20, right: 9, bottom: 19, left: 9 }, true],
    [{ top: 19, right: 10, bottom: 19, left: 9 }, true],
    [{ top: 19, right: 9, bottom: 20, left: 9 }, true],
    [{ top: 19, right: 9, bottom: 19, left: 10 }, true],
  ] satisfies [SideObject, boolean][])(
    'matches Floating UI hide() for reference overflow %#',
    async (overflow, expected) => {
      const state = createState({ x: 1, y: 2, width: 10, height: 20 }, overflow);

      const nativeResult = await nativeHide().fn(state);
      const result = await hide.fn(state);

      expect(result.data?.referenceHidden).toBe(nativeResult.data?.referenceHidden);
      expect(result.data?.referenceHidden).toBe(expected);
      expect(state.platform.detectOverflow).toHaveBeenCalledTimes(2);
      expect(state.platform.detectOverflow).toHaveBeenNthCalledWith(1, state, {
        elementContext: 'reference',
      });
      expect(state.platform.detectOverflow).toHaveBeenNthCalledWith(2, state, {
        elementContext: 'reference',
      });
    },
  );

  it('treats an all-zero reference rect as hidden', async () => {
    const state = createState(
      { x: 0, y: 0, width: 0, height: 0 },
      { top: -1, right: -1, bottom: -1, left: -1 },
    );

    const nativeResult = await nativeHide().fn(state);
    const result = await hide.fn(state);

    expect(nativeResult.data?.referenceHidden).toBe(false);
    expect(result.data?.referenceHidden).toBe(true);
  });
});

describe('the first place of an open', () => {
  const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
  const translateY = (element: Element) => new DOMMatrix(getComputedStyle(element).transform).f;

  it.each([
    { family: 'Popover', parts: Popover },
    { family: 'Menu', parts: Menu },
    { family: 'Tooltip', parts: Tooltip },
    { family: 'PreviewCard', parts: PreviewCard },
  ] as const)(
    '$family shows the positioner at its place and the popup at the `enter-from` of its side in the first frame',
    async ({ family, parts }) => {
      const handle = parts.createHandle();
      mount(PopupFirstPlace, { family, handle });
      await nextTick();
      handle.open('trigger');
      const firstFrame = await new Promise((resolve) =>
        requestAnimationFrame(() => {
          const positioner = byTestId('positioner');
          const popup = byTestId('popup');
          resolve({
            positioner: {
              transitions: positioner.getAnimations().length,
              rect: positioner.getBoundingClientRect().toJSON(),
            },
            popup: {
              side: popup.dataset.side,
              translateY: translateY(popup),
              animations: popup.getAnimations().map((animation) => animation.constructor.name),
            },
          });
        }),
      );
      // The enter goes from the `enter-from` of the side that the popup is on.
      const popup = byTestId('popup');
      await nextEvent(popup, 'transitionrun');
      expect(translateY(popup)).toBeGreaterThan(0);
      expect(firstFrame).toEqual({
        positioner: {
          transitions: 0,
          rect: byTestId('positioner').getBoundingClientRect().toJSON(),
        },
        popup: { side: 'top', translateY: 50, animations: ['CSSAnimation'] },
      });
    },
  );

  it('keeps a transition that started before the place, such as of a popup that loses `hidden`', async () => {
    const handle = Popover.createHandle();
    mount(PopupFirstPlace, { family: 'Popover', handle, keepMounted: true });
    // The browser computes the style of the closed popup.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    handle.open('trigger');
    const firstFrame = await new Promise((resolve) =>
      requestAnimationFrame(() => {
        const popup = byTestId('popup');
        resolve({
          positioner: byTestId('positioner').getAnimations().length,
          popup: {
            side: popup.dataset.side,
            transitions: popup
              .getAnimations()
              .map((animation) => (animation as CSSTransition).transitionProperty),
            opacity: Number(getComputedStyle(popup).opacity) < 0.5,
          },
        });
      }),
    );
    expect(firstFrame).toEqual({
      positioner: 0,
      popup: { side: 'top', transitions: ['opacity'], opacity: true },
    });
  });

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const centerX = (element: Element) => {
    const rect = element.getBoundingClientRect();
    return rect.left + rect.width / 2;
  };
  const placeTransitions = (element: Element) =>
    element.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty);

  it('shows a kept popup at its trigger in the first frame of an open after a close at another trigger', async () => {
    const handle = Popover.createHandle();
    mount(PopupFirstPlace, { family: 'Popover', handle, keepMounted: true });
    await nextFrame();
    handle.open('trigger');
    await nextFrame();
    handle.close();
    await nextFrame();
    handle.open('second');
    const firstFrame = await new Promise((resolve) =>
      requestAnimationFrame(() => {
        const positioner = byTestId('positioner');
        const second = document.getElementById('second')!;
        resolve({
          transitions: placeTransitions(positioner),
          atTrigger: Math.abs(centerX(positioner) - centerX(second)) < 1,
        });
      }),
    );
    expect(firstFrame).toEqual({ transitions: [], atTrigger: true });
  });

  it('moves an open popup to another trigger with the transition of its place', async () => {
    const handle = Popover.createHandle();
    mount(PopupFirstPlace, { family: 'Popover', handle });
    await nextTick();
    handle.open('trigger');
    await nextFrame();
    handle.open('second');
    const firstFrame = await new Promise((resolve) =>
      requestAnimationFrame(() => {
        const positioner = byTestId('positioner');
        const second = document.getElementById('second')!;
        resolve({
          transitions: placeTransitions(positioner),
          atTrigger: Math.abs(centerX(positioner) - centerX(second)) < 1,
        });
      }),
    );
    expect(firstFrame).toEqual({ transitions: ['left'], atTrigger: false });
  });

  it.each([
    {
      family: 'Select, aligned with its trigger',
      fixture: SelectParts,
      props: {
        root: { defaultValue: 'banana' },
        positioner: {},
        trigger: { style: 'margin-top: 200px' },
      },
      trigger: '[data-testid="trigger"]',
    },
    { family: 'Menu', fixture: MenuParts, props: {}, trigger: '[data-testid="trigger"]' },
    {
      family: 'Combobox, its trigger the control',
      fixture: ComboboxStatic,
      props: { inputInPopup: true },
      trigger: '[data-testid="trigger"]',
    },
    { family: 'Popover', fixture: PopoverParts, props: {}, trigger: '[data-key="t"]' },
  ])(
    'with a transition of 0.01 ms on each element, a mouse press on the trigger opens $family, and the popup stays open with the focus',
    async ({ fixture, props, trigger }) => {
      addReducedMotionRule();
      mount(fixture, props);
      await nextTick();
      const element = document.querySelector<HTMLElement>(trigger)!;
      expect(document.activeElement).toBe(document.body);
      await userEvent.click(element);
      await waitFor(() =>
        expect(byTestId('popup')).toContainElement(document.activeElement as HTMLElement),
      );
      expect(element).toHaveAttribute('aria-expanded', 'true');
    },
  );

  it('places a disabled portal inside a positioned container on the first frame while letting content focus at mount', async () => {
    const handle = Popover.createHandle();
    const log: PopupContentReading[] = [];
    mount(PopoverPlaceWithFocus, {
      mode: 'relative',
      handle,
      log: { add: (entry: PopupContentReading) => log.push(entry) },
    });
    await nextTick();
    handle.open('trigger');
    const firstFrame = await new Promise<{
      topDiff: number;
      leftDiff: number;
      opacity: string;
    }>((resolve) =>
      requestAnimationFrame(() => {
        const trigger = byTestId('trigger').getBoundingClientRect();
        const pos = byTestId('positioner');
        const rect = pos.getBoundingClientRect();
        resolve({
          topDiff: Math.abs(rect.top - trigger.bottom),
          leftDiff: Math.abs(rect.left - trigger.left),
          opacity: pos.style.opacity,
        });
      }),
    );
    expect(log).toEqual([{ shown: true, sized: true, focused: true }]);
    expect(document.activeElement).toBe(byTestId('field'));
    expect(firstFrame.opacity).toBe('');
    expect(firstFrame.topDiff).toBeLessThan(1);
    expect(firstFrame.leftDiff).toBeLessThan(1);
  });

  it('keeps a scrolled page in place when content calls `focus()` at mount, and places the popup on the first frame', async () => {
    const handle = Popover.createHandle();
    const log: PopupContentReading[] = [];
    mount(PopoverPlaceWithFocus, {
      mode: 'scrolled',
      handle,
      log: { add: (entry: PopupContentReading) => log.push(entry) },
    });
    await nextTick();
    window.scrollTo(0, 1800);
    const before = window.scrollY;
    try {
      handle.open('trigger');
      const firstFrame = await new Promise<{
        topDiff: number;
        scrollY: number;
        opacity: string;
      }>((resolve) =>
        requestAnimationFrame(() => {
          const trigger = byTestId('trigger').getBoundingClientRect();
          const pos = byTestId('positioner');
          const rect = pos.getBoundingClientRect();
          resolve({
            topDiff: Math.abs(rect.top - trigger.bottom),
            scrollY: window.scrollY,
            opacity: pos.style.opacity,
          });
        }),
      );
      expect(log).toEqual([{ shown: true, sized: true, focused: true }]);
      expect(document.activeElement).toBe(byTestId('field'));
      expect(firstFrame.opacity).toBe('');
      expect(firstFrame.scrollY).toBe(before);
      expect(firstFrame.topDiff).toBeLessThan(1);
    } finally {
      window.scrollTo(0, 0);
    }
  });

  it('flips a popup whose height comes only from its content to the open side on the first frame with no transitions', async () => {
    const handle = Popover.createHandle();
    mount(PopoverPlaceWithFocus, { mode: 'content-sized', handle });
    await nextTick();
    handle.open('trigger');
    const firstFrame = await new Promise<{ side: string | null; transitions: number }>((resolve) =>
      requestAnimationFrame(() => {
        const pos = byTestId('positioner');
        resolve({ side: pos.getAttribute('data-side'), transitions: pos.getAnimations().length });
      }),
    );
    expect(firstFrame).toEqual({ side: 'top', transitions: 0 });
  });
});

describe('a resize notice', () => {
  const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const frames = async (count: number) => {
    for (let frame = 0; frame < count; frame += 1) await nextFrame();
  };

  // A list with `max-height: var(--available-height)` is as high as the room under its anchor, so
  // each place that follows a moving anchor resizes the positioner.
  const cap = 'max-height: var(--available-height); overflow: auto';
  const many = <Item>(make: (index: number) => Item) =>
    Array.from({ length: 200 }, (_, i) => make(i));
  // The default `collisionPadding`.
  const edge = 5;

  it.each([
    {
      family: 'Combobox',
      fixture: ComboboxStatic,
      props: {
        root: { defaultOpen: true },
        items: many((index) => `Item ${index}`),
        popup: { style: cap },
      },
      anchorSelector: '[data-testid="input"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Autocomplete',
      fixture: AutocompleteParts,
      props: {
        root: { defaultOpen: true },
        items: many((index) => `Item ${index}`),
        list: { style: cap },
      },
      anchorSelector: '[data-testid="input"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Menu',
      fixture: MenuParts,
      props: {
        root: { defaultOpen: true },
        items: many((index) => ({ key: `item-${index}` })),
        popup: { style: cap },
      },
      anchorSelector: '[data-testid="trigger"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Select',
      fixture: SelectParts,
      props: {
        root: { defaultOpen: true },
        items: many((index) => ({ value: `item-${index}`, text: `Item ${index}` })),
        popup: { style: cap },
      },
      anchorSelector: '[data-testid="trigger"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Popover',
      fixture: PopoverParts,
      props: {
        root: { defaultOpen: true },
        positioner: { side: 'bottom', collisionAvoidance: { side: 'none' } },
        popup: { style: `height: 3000px; ${cap}` },
      },
      anchorSelector: '[data-key="t"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Tooltip',
      fixture: TooltipParts,
      props: {
        tooltips: [
          {
            name: 't',
            root: { defaultOpen: true },
            positioner: { side: 'bottom', collisionAvoidance: { side: 'none' } },
            popup: { style: `height: 3000px; ${cap}` },
          },
        ],
      },
      anchorSelector: '[data-key="t"]',
      popupSelector: '[data-testid="popup-t"]',
    },
  ])(
    '$family: a list as high as the room gives no resize loop error while its anchor moves',
    async ({ fixture, props, anchorSelector, popupSelector }) => {
      const errors: string[] = [];
      const onError = (event: ErrorEvent) => errors.push(event.message);
      window.addEventListener('error', onError);
      onTestFinished(() => window.removeEventListener('error', onError));
      const { root } = mount(fixture, props);
      root.style.cssText = 'position: fixed; top: 100px; left: 20px';
      await nextTick();
      await waitFor(() => expect(document.querySelector(popupSelector)).toBeVisible());
      await nextFrame();
      // The anchor moves one pixel in each frame, as the content of a Dialog moves while it opens.
      // The test sets the time of a paused animation, so the moves do not depend on the speed of
      // the machine.
      const move = root.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(100px)' }],
        { duration: 100_000, fill: 'forwards' },
      );
      move.pause();
      onTestFinished(() => move.cancel());
      for (let pixel = 1; pixel <= 20; pixel += 1) {
        move.currentTime = pixel * 1000;
        await nextFrame();
      }
      // The popup follows the anchor, and its list has the room under the anchor.
      const positioner = document.querySelector<HTMLElement>(popupSelector)!.parentElement!;
      const below = () => document.querySelector(anchorSelector)!.getBoundingClientRect().bottom;
      await waitFor(() => expect(positioner.getBoundingClientRect().top).toBeCloseTo(below(), 0));
      await waitFor(() =>
        expect(positioner.getBoundingClientRect().height).toBeCloseTo(
          innerHeight - edge - below(),
          0,
        ),
      );
      await frames(2);
      expect(errors).toEqual([]);
    },
  );

  it.each([
    {
      family: 'Popover',
      fixture: PopoverParts,
      props: {
        root: { defaultOpen: true },
        triggers: [{ key: 't', attrs: { style: 'position: fixed; top: 300px; left: 100px' } }],
        positioner: { side: 'top', sideOffset: 8, collisionAvoidance: { side: 'none' } },
        popup: { style: 'width: 200px' },
      },
      trigger: '[data-key="t"]',
    },
    {
      family: 'Menu',
      fixture: MenuParts,
      props: {
        root: { defaultOpen: true },
        trigger: { style: 'position: fixed; top: 300px; left: 100px' },
        positioner: { side: 'top', sideOffset: 8, collisionAvoidance: { side: 'none' } },
        popup: { style: 'width: 200px' },
      },
      trigger: '[data-testid="trigger"]',
    },
  ])(
    '$family on the top side stays at its distance from the trigger in the frame of each growth',
    async ({ fixture, props, trigger }) => {
      mount(fixture, props);
      await waitFor(() => expect(byTestId('popup')).toBeVisible());
      await frames(3);
      const popup = byTestId('popup');
      const read = () => ({
        height: popup.getBoundingClientRect().height,
        gap:
          document.querySelector(trigger)!.getBoundingClientRect().top -
          popup.getBoundingClientRect().bottom,
      });
      // The frame after the change shows what the browser painted in the frame of the change, which
      // includes the place that the notice of the change gave.
      const grow = (paddingBottom: string) =>
        new Promise<ReturnType<typeof read>>((resolve) =>
          requestAnimationFrame(() => {
            popup.style.paddingBottom = paddingBottom;
            requestAnimationFrame(() => resolve(read()));
          }),
        );
      const before = read();
      const first = await grow('40px');
      await frames(3);
      const second = await grow('80px');
      expect(first.height - before.height).toBeCloseTo(40, 0);
      expect(second.height - first.height).toBeCloseTo(40, 0);
      expect(first.gap).toBeCloseTo(before.gap, 0);
      expect(second.gap).toBeCloseTo(before.gap, 0);
    },
  );

  it.each([
    { kind: 'an element', virtual: false },
    { kind: 'a virtual element with a context element', virtual: true },
  ])('centers the popup on $kind that gets narrower', async ({ virtual }) => {
    const anchor = document.body.appendChild(document.createElement('div'));
    anchor.style.cssText = 'position: fixed; top: 300px; left: 100px; width: 150px; height: 20px';
    onTestFinished(() => anchor.remove());
    mount(PopoverParts, {
      root: { defaultOpen: true },
      positioner: {
        anchor: virtual
          ? { contextElement: anchor, getBoundingClientRect: () => anchor.getBoundingClientRect() }
          : anchor,
      },
      popup: { style: 'width: 40px' },
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    const center = () => {
      const rect = byTestId('positioner').getBoundingClientRect();
      return Math.round(rect.left + rect.width / 2);
    };
    expect(center()).toBe(175);
    // The first frames place the popup for other causes. The change comes after them, so only the
    // resize observer can see it.
    await frames(5);
    anchor.style.width = '50px';
    await waitFor(() => expect(center()).toBe(125));
  });

  /**
   * Records the observed targets of each `ResizeObserver` that the page makes, and the calls of
   * their callbacks.
   */
  function spyOnObservers() {
    const Observer = window.ResizeObserver;
    const spy = { observers: [] as { targets: Set<Element> }[], calls: 0 };
    window.ResizeObserver = class extends Observer {
      targets = new Set<Element>();
      constructor(callback: ResizeObserverCallback) {
        super((entries, observer) => {
          spy.calls += 1;
          callback(entries, observer);
        });
        spy.observers.push(this);
      }
      override observe(target: Element, options?: ResizeObserverOptions) {
        this.targets.add(target);
        super.observe(target, options);
      }
      override unobserve(target: Element) {
        this.targets.delete(target);
        super.unobserve(target);
      }
      override disconnect() {
        this.targets.clear();
        super.disconnect();
      }
    };
    onTestFinished(() => {
      window.ResizeObserver = Observer;
    });
    return spy;
  }

  it('observes nothing after a close in the frame after a place', async () => {
    const spy = spyOnObservers();
    const root = reactive({ open: true });
    mount(PopoverParts, { root, popup: { style: 'width: 200px' } });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(3);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => {
        // The notice of this change comes in this frame, and its place leaves the positioner.
        byTestId('popup').style.paddingBottom = '40px';
        // In the next frame, this callback runs before the callback that observes the positioner
        // again.
        requestAnimationFrame(() => {
          root.open = false;
          resolve();
        });
      }),
    );
    await frames(2);
    const calls = spy.calls;
    await frames(6);
    expect(spy.observers.filter((observer) => observer.targets.size > 0)).toEqual([]);
    expect(spy.calls).toBe(calls);
  });

  it('gives no notice in each frame to a card at the line of a wrapped link', async () => {
    const spy = spyOnObservers();
    mount(PreviewCardLinks, { trigger: { delay: 0 }, positioner: { side: 'top' } });
    const line = linesOf(document.getElementById('overlap')!)[1]!;
    await userEvent.pointer({
      coords: { x: (line.left + line.right) / 2, y: (line.top + line.bottom) / 2 },
    });
    await waitFor(() => expect(byTestId('positioner').style.opacity).toBe(''));
    await frames(6);
    const calls = spy.calls;
    await frames(10);
    expect(spy.calls).toBe(calls);
  });
});
