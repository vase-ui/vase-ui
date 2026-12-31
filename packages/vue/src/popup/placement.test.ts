import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { hide as nativeHide } from '@floating-ui/vue';
import type { MiddlewareState, Rect, SideObject } from '@floating-ui/vue';
import { nextTick, reactive, type Component } from 'vue';
import { Menu } from '@vase-ui/vue/menu';
import { Popover } from '@vase-ui/vue/popover';
import { PreviewCard } from '@vase-ui/vue/preview-card';
import { Tooltip } from '@vase-ui/vue/tooltip';
import { addReducedMotionRule, nextEvent } from '../../test/animation';
import AutocompleteParts from '../../test/fixtures/AutocompleteParts.vue';
import ComboboxChipsScrollArea from '../../test/fixtures/ComboboxChipsScrollArea.vue';
import ComboboxStatic from '../../test/fixtures/ComboboxStatic.vue';
import MenuFilterTree from '../../test/fixtures/MenuFilterTree.vue';
import MenuParts from '../../test/fixtures/MenuParts.vue';
import PopoverFilter from '../../test/fixtures/PopoverFilter.vue';
import PopoverParts from '../../test/fixtures/PopoverParts.vue';
import PopoverPlaceWithFocus from '../../test/fixtures/PopoverPlaceWithFocus.vue';
import PopoverViewportParts from '../../test/fixtures/PopoverViewportParts.vue';
import PopupFirstPlace from '../../test/fixtures/PopupFirstPlace.vue';
import PopupMovingText from '../../test/fixtures/PopupMovingText.vue';
import PopupTriggerLeaves from '../../test/fixtures/PopupTriggerLeaves.vue';
import PreviewCardLinks from '../../test/fixtures/PreviewCardLinks.vue';
import type { PopupContentReading } from '../../test/fixtures/popupContent';
import SelectParts from '../../test/fixtures/SelectParts.vue';
import TooltipParts from '../../test/fixtures/TooltipParts.vue';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';
import { linesOf } from '../preview-card/line';
import { hide, type PlacementProps } from './placement';
import { existingByTestId as byTestId } from '../../test/page';
import { waitSingleFrame } from '../../test/wait';

const floatingRect: Rect = { x: 0, y: 0, width: 5, height: 5 };

// A popup with this style is as high as the room on its side, so each place that follows a moving
// anchor resizes the positioner.
const availableHeightStyle = 'max-height: var(--available-height); overflow: auto';

const collisionPadding = 5;

const frames = async (count: number) => {
  for (let frame = 0; frame < count; frame += 1) await waitSingleFrame();
};
const collectErrors = () => {
  const errors: string[] = [];
  const onError = (event: ErrorEvent) => errors.push(event.message);
  window.addEventListener('error', onError);
  onTestFinished(() => window.removeEventListener('error', onError));
  return errors;
};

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

  it('ends the transition that `--available-height` starts in `max-height` before the first frame of an open', async () => {
    const style = document.head.appendChild(document.createElement('style'));
    onTestFinished(() => style.remove());
    style.textContent =
      '.first-place-popup { max-height: var(--available-height); transition: all 100s }';
    const handle = Popover.createHandle();
    mount(PopupFirstPlace, { family: 'Popover', handle });
    await nextTick();
    handle.open('trigger');
    const firstFrame = await new Promise((resolve) =>
      requestAnimationFrame(() => resolve(getComputedStyle(byTestId('popup')).maxHeight)),
    );
    expect(firstFrame).toBe(byTestId('positioner').style.getPropertyValue('--available-height'));
  });

  const placeTransitions = (element: Element) =>
    element.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty);
  /** The text goes from 0 to -300 px in 100 s. */
  const readText = (text: Element) => ({
    transitions: placeTransitions(text),
    isNearStart: new DOMMatrix(getComputedStyle(text).transform).e > -60,
  });
  const movingText = { transitions: ['transform'], isNearStart: true };

  it.each(
    [
      { family: 'Autocomplete', keys: ['fi', '{Backspace}'] },
      { family: 'Combobox', keys: ['{ArrowDown}', '{ArrowDown}'] },
    ].flatMap((open) => [false, true].map((keepMounted) => ({ ...open, keepMounted }))),
  )(
    '$family with `keepMounted: $keepMounted`: at each open, the text of the highlighted item moves to an end that follows the width of the popup',
    async ({ family, keys, keepMounted }) => {
      mount(PopupMovingText, { family, keepMounted });
      await nextTick();
      const control = byTestId('control');
      const texts = [];
      for (const key of keys) {
        control.focus();
        await userEvent.keyboard(key);
        await waitFor(() => {
          expect(byTestId('positioner').style.opacity).toBe('');
          expect(document.querySelector('[data-highlighted]')).not.toBeNull();
        });
        await waitSingleFrame();
        texts.push(readText(document.querySelector('[data-highlighted] .moving-text')!));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(control).toHaveAttribute('aria-expanded', 'false'));
      }
      expect(texts).toEqual([movingText, movingText]);
    },
  );

  const readFirstFrame = () => {
    byTestId('control').click();
    return new Promise((resolve) =>
      requestAnimationFrame(() => {
        const limited = byTestId('limited');
        resolve({
          text: readText(document.querySelector('.moving-text')!),
          limited: {
            transitions: placeTransitions(limited),
            maxHeight: getComputedStyle(limited).maxHeight,
          },
        });
      }),
    );
  };

  it('keeps a transition that the content starts in the update of the place, and ends the one that `--available-height` starts', async () => {
    mount(PopupMovingText, { family: 'Popover' });
    await nextTick();
    const firstFrame = await readFirstFrame();
    const maxHeight = byTestId('positioner').style.getPropertyValue('--available-height');
    expect(firstFrame).toEqual({ text: movingText, limited: { transitions: [], maxHeight } });
  });

  it('keeps an `--available-height` of the developer, and starts no transition from it in the content', async () => {
    mount(PopupMovingText, {
      family: 'Popover',
      positioner: { style: '--available-height: 50px' },
    });
    await nextTick();
    expect(await readFirstFrame()).toEqual({
      text: movingText,
      limited: { transitions: [], maxHeight: '50px' },
    });
  });

  const centerX = (element: Element) => {
    const rect = element.getBoundingClientRect();
    return rect.left + rect.width / 2;
  };

  it('shows a kept popup at its trigger in the first frame of an open after a close at another trigger', async () => {
    const handle = Popover.createHandle();
    mount(PopupFirstPlace, { family: 'Popover', handle, keepMounted: true });
    await waitSingleFrame();
    handle.open('trigger');
    await waitSingleFrame();
    handle.close();
    await waitSingleFrame();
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
    await waitSingleFrame();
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

  it('after a second open at the same place, moves the popup with the transition of its place when its trigger resizes', async () => {
    const handle = Popover.createHandle();
    mount(PopupFirstPlace, { family: 'Popover', handle, keepMounted: true });
    await nextTick();
    handle.open('trigger');
    await waitSingleFrame();
    handle.close();
    await waitSingleFrame();
    handle.open('trigger');
    // The size reports of the open include the positioner. A later report has only the trigger, and
    // its place then changes `left` before the size variables.
    await frames(3);
    const positioner = byTestId('positioner');
    await nextEvent(positioner, 'transitionrun', {
      action: () => (document.getElementById('trigger')!.style.width = '300px'),
    });
    expect(placeTransitions(positioner)).toEqual(['left']);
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

describe('a trigger that leaves the DOM in the update of the open', () => {
  const place = () => byTestId('positioner').getBoundingClientRect().toJSON();
  const trigger = () => document.querySelector<HTMLElement>('.leaving-trigger');
  const placed = () => waitFor(() => expect(byTestId('positioner')?.style.opacity).toBe(''));

  it.each([
    { popup: 'a popover', props: { family: 'Popover' } },
    {
      popup: 'a popover with a handle',
      props: { family: 'Popover', handle: Popover.createHandle() },
    },
    { popup: 'a menu', props: { family: 'Menu' } },
    { popup: 'a select over its trigger', props: { family: 'Select' } },
    {
      popup: 'a select with no room to cover its trigger',
      props: { family: 'Select' },
      style: '.leaving-trigger { top: 10px !important }',
    },
    {
      popup: 'a select beside its trigger',
      props: { family: 'Select', positioner: { alignItemWithTrigger: false } },
    },
    { popup: 'a combobox with its input in the popup', props: { family: 'Combobox' } },
  ])(
    'after a mouse press, $popup opens at the place of the trigger and takes the focus',
    async ({ props, style = '' }) => {
      const sheet = document.head.appendChild(document.createElement('style'));
      onTestFinished(() => sheet.remove());
      sheet.textContent = style;
      const places: unknown[] = [];
      for (const leaves of [false, true]) {
        const { unmount } = mount(PopupTriggerLeaves, { ...props, leaves });
        await nextTick();
        await userEvent.click(trigger()!);
        await placed();
        await waitFor(() =>
          expect(byTestId('popup')).toContainElement(document.activeElement as HTMLElement),
        );
        expect(trigger() === null).toBe(leaves);
        const origin = getComputedStyle(byTestId('popup')).getPropertyValue('--transform-origin');
        places.push({ ...place(), origin });
        unmount();
      }
      expect(places[1]).toEqual(places[0]);
    },
  );

  it('the popup opens at the place of the trigger when the parent opens it', async () => {
    const { exposed } = mount(PopupTriggerLeaves, { family: 'Popover', leaves: true });
    await nextTick();
    const { bottom } = trigger()!.getBoundingClientRect();
    exposed.open();
    await placed();
    expect(place().top).toBe(bottom);
  });

  it('the popup moves with the page at a scroll', async () => {
    const page = document.body.appendChild(document.createElement('div'));
    page.style.height = '3000px';
    onTestFinished(() => {
      window.scrollTo(0, 0);
      page.remove();
    });
    mount(PopupTriggerLeaves, { family: 'Popover', leaves: true });
    await nextTick();
    await userEvent.click(trigger()!);
    await placed();
    const { top } = place();
    window.scrollTo(0, 40);
    await frames(3);
    expect(place().top).toBe(top - 40);
  });
});

describe('a resize notice', () => {
  /**
   * An anchor in the container is deeper than the content of a popup in a portal, as a field in a
   * dialog is.
   */
  const deepContainer = () => {
    const outer = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => outer.remove());
    let container = outer;
    for (let depth = 1; depth < 10; depth += 1) {
      container = container.appendChild(document.createElement('div'));
    }
    return container;
  };

  const twoHundred = <Item>(make: (index: number) => Item) =>
    Array.from({ length: 200 }, (_, index) => make(index));

  it.each([
    {
      family: 'Combobox',
      fixture: ComboboxStatic,
      props: {
        root: { defaultOpen: true },
        items: twoHundred((index) => `Item ${index}`),
        popup: { style: availableHeightStyle },
      },
      anchorSelector: '[data-testid="input"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Autocomplete',
      fixture: AutocompleteParts,
      props: {
        root: { defaultOpen: true },
        items: twoHundred((index) => `Item ${index}`),
        list: { style: availableHeightStyle },
      },
      anchorSelector: '[data-testid="input"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Menu',
      fixture: MenuParts,
      props: {
        root: { defaultOpen: true },
        items: twoHundred((index) => ({ key: `item-${index}` })),
        popup: { style: availableHeightStyle },
      },
      anchorSelector: '[data-testid="trigger"]',
      popupSelector: '[data-testid="popup"]',
    },
    {
      family: 'Select',
      fixture: SelectParts,
      props: {
        root: { defaultOpen: true },
        items: twoHundred((index) => ({ value: `item-${index}`, text: `Item ${index}` })),
        popup: { style: availableHeightStyle },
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
        popup: { style: `height: 3000px; ${availableHeightStyle}` },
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
            popup: { style: `height: 3000px; ${availableHeightStyle}` },
          },
        ],
      },
      anchorSelector: '[data-key="t"]',
      popupSelector: '[data-testid="popup-t"]',
    },
  ])(
    '$family: a popup as high as the room gives no resize loop error while its anchor moves',
    async ({ fixture, props, anchorSelector, popupSelector }) => {
      const errors = collectErrors();
      const { root } = mount(fixture, props);
      root.style.cssText = 'position: fixed; top: 100px; left: 20px';
      await nextTick();
      await waitFor(() => expect(document.querySelector(popupSelector)).toBeVisible());
      await waitSingleFrame();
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
        await waitSingleFrame();
      }
      const positioner = document.querySelector<HTMLElement>(popupSelector)!.parentElement!;
      const below = () => document.querySelector(anchorSelector)!.getBoundingClientRect().bottom;
      await waitFor(() => expect(positioner.getBoundingClientRect().top).toBeCloseTo(below(), 0));
      await waitFor(() =>
        expect(positioner.getBoundingClientRect().height).toBeCloseTo(
          innerHeight - collisionPadding - below(),
          0,
        ),
      );
      await frames(2);
      expect(errors).toEqual([]);
    },
  );

  it('a multiple Combobox whose chips wrap gives no resize loop error to a ScrollArea in its popup', async () => {
    const errors = collectErrors();
    const items = twoHundred((index) => `Item ${index}`);
    const root = reactive({ defaultOpen: true, modelValue: [] as string[] });
    mount(ComboboxChipsScrollArea, { root, items }, deepContainer());
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(3);
    const chips = byTestId('chips');
    const startHeight = chips.getBoundingClientRect().height;
    // A chip in each third frame, as a user picks items. The chips wrap twice.
    for (const item of items.slice(0, 8)) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => {
          root.modelValue = [...root.modelValue, item];
          resolve();
        }),
      );
      await frames(2);
    }
    const below = () => chips.getBoundingClientRect().bottom;
    expect(chips.getBoundingClientRect().height).toBeGreaterThan(startHeight * 2);
    await waitFor(() =>
      expect(byTestId('positioner').getBoundingClientRect().top).toBeCloseTo(below(), 0),
    );
    await waitFor(() =>
      expect(byTestId('viewport').getBoundingClientRect().height).toBeCloseTo(
        innerHeight - collisionPadding - below(),
        0,
      ),
    );
    await frames(2);
    expect(errors).toEqual([]);
  });

  it('a popup as wide as an anchor that gets wider in each frame follows it in the frame of each change after the first, with no resize loop error for an observer of an element in the popup', async () => {
    const errors = collectErrors();
    const anchor = deepContainer().appendChild(document.createElement('div'));
    anchor.style.cssText = 'position: fixed; top: 100px; left: 100px; width: 150px; height: 20px';
    mount(PopoverParts, {
      root: { defaultOpen: true },
      positioner: { anchor, collisionAvoidance: { side: 'none' } },
      popup: { style: 'width: var(--anchor-width)' },
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    // An observer of the page, as a ScrollArea or a virtual list has.
    const button = byTestId('first');
    button.style.width = '100%';
    const observer = new ResizeObserver(() => {});
    observer.observe(button);
    onTestFinished(() => observer.disconnect());
    // An observer that the test makes after the one of the placement runs after it, after its
    // microtasks, so it reads the layout that the frame paints.
    const lags: number[] = [];
    const reader = new ResizeObserver(() =>
      lags.push(
        anchor.getBoundingClientRect().width - byTestId('popup').getBoundingClientRect().width,
      ),
    );
    reader.observe(anchor);
    onTestFinished(() => reader.disconnect());
    await frames(3);
    lags.length = 0;
    for (let width = 151; width <= 170; width += 1) {
      anchor.style.width = `${width}px`;
      await waitSingleFrame();
    }
    await frames(2);
    // The first notice has no entry of the positioner, so the next frame writes its size
    // variables. Each later notice has an entry of the positioner.
    expect(lags).toHaveLength(20);
    expect(lags.slice(1)).toEqual(Array.from({ length: 19 }, () => 0));
    expect(byTestId('popup').getBoundingClientRect().width).toBe(170);
    expect(errors).toEqual([]);
  });

  it('a popup on the bottom side stays at its distance from an anchor that gets higher, in the frame of the change', async () => {
    const anchor = deepContainer().appendChild(document.createElement('div'));
    anchor.style.cssText = 'position: fixed; top: 100px; left: 100px; width: 150px; height: 20px';
    mount(PopoverParts, {
      root: { defaultOpen: true },
      positioner: { anchor, sideOffset: 8, collisionAvoidance: { side: 'none' } },
      popup: { style: 'width: 40px' },
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    const gap = () =>
      byTestId('popup').getBoundingClientRect().top - anchor.getBoundingClientRect().bottom;
    // An observer that the test makes after the one of the placement runs after it, after its
    // microtasks, so it reads the layout that the frame paints. In the next frame, the place of the
    // layout shift observer between the frames would hide a late place.
    const painted: number[] = [];
    const reader = new ResizeObserver(() => painted.push(gap()));
    reader.observe(anchor);
    onTestFinished(() => reader.disconnect());
    await frames(3);
    painted.length = 0;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => {
        anchor.style.height = '50px';
        resolve();
      }),
    );
    await frames(2);
    expect(painted).toHaveLength(1);
    expect(painted[0]).toBeCloseTo(8, 0);
  });

  it('a popup on the top side stays at its distance from the trigger in the frame of each growth', async () => {
    mount(PopoverParts, {
      root: { defaultOpen: true },
      triggers: [{ key: 't', attrs: { style: 'position: fixed; top: 300px; left: 100px' } }],
      positioner: { side: 'top', sideOffset: 8, collisionAvoidance: { side: 'none' } },
      popup: { style: 'width: 200px' },
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(3);
    const popup = byTestId('popup');
    const read = () => ({
      height: popup.getBoundingClientRect().height,
      gap:
        document.querySelector('[data-key="t"]')!.getBoundingClientRect().top -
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
  });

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

  interface ObserverRecord {
    targets: Set<Element>;
    observed: Set<Element>;
    calls: number;
  }

  function spyOnObservers() {
    const Observer = window.ResizeObserver;
    const records: ObserverRecord[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class extends Observer {
        readonly record: ObserverRecord;
        constructor(callback: ResizeObserverCallback) {
          const record: ObserverRecord = { targets: new Set(), observed: new Set(), calls: 0 };
          super((entries, observer) => {
            record.calls += 1;
            callback(entries, observer);
          });
          this.record = record;
          records.push(record);
        }
        override observe(target: Element, options?: ResizeObserverOptions) {
          this.record.targets.add(target);
          this.record.observed.add(target);
          super.observe(target, options);
        }
        override unobserve(target: Element) {
          this.record.targets.delete(target);
          super.unobserve(target);
        }
        override disconnect() {
          this.record.targets.clear();
          super.disconnect();
        }
      },
    );
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    return (element: Element) => records.filter((record) => record.observed.has(element));
  }

  const callsOf = (records: ObserverRecord[]) =>
    records.reduce((sum, record) => sum + record.calls, 0);

  it('observes nothing after a close in the frame after a place, also after a resize of the window', async () => {
    const observersOf = spyOnObservers();
    const root = reactive({ open: true });
    const offsetParent = document.body.appendChild(document.createElement('div'));
    offsetParent.style.cssText = 'position: relative; height: 300px';
    onTestFinished(() => offsetParent.remove());
    mount(PopoverParts, { root, portal: { to: offsetParent }, popup: { style: 'width: 200px' } });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    const placement = observersOf(byTestId('positioner'));
    expect(placement).toHaveLength(1);
    await frames(3);
    expect(placement[0]!.targets).toContain(offsetParent);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => {
        // The notice of this change comes in this frame, and its place stops the observation of
        // the positioner.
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
    const calls = callsOf(placement);
    window.dispatchEvent(new Event('resize'));
    await frames(6);
    expect(placement[0]!.targets).toEqual(new Set());
    expect(callsOf(placement)).toBe(calls);
  });

  it('observes nothing after the anchor closes the popup while a notice reads its rectangle', async () => {
    const observersOf = spyOnObservers();
    const root = reactive({ open: true });
    let left = 100;
    let closes = false;
    const anchor = {
      getBoundingClientRect: () => {
        if (closes) root.open = false;
        return new DOMRect(left, 100, 50, 20);
      },
    };
    mount(PopoverParts, { root, positioner: { anchor }, popup: { style: 'width: 200px' } });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    const placement = observersOf(byTestId('positioner'));
    await frames(3);
    left = 150;
    closes = true;
    byTestId('popup').style.width = '250px';
    await waitFor(() => expect(document.querySelector('[data-testid="popup"]')).toBeNull());
    await frames(3);
    const calls = callsOf(placement);
    await frames(6);
    expect(placement[0]!.targets).toEqual(new Set());
    expect(callsOf(placement)).toBe(calls);
  });

  it('gives no notice in each frame after the anchor left the document', async () => {
    const observersOf = spyOnObservers();
    const anchor = document.body.appendChild(document.createElement('div'));
    anchor.style.cssText = 'position: fixed; top: 100px; left: 100px; width: 150px; height: 20px';
    mount(PopoverParts, { root: { defaultOpen: true }, positioner: { anchor } });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    const placement = observersOf(byTestId('positioner'));
    await frames(3);
    anchor.remove();
    await frames(6);
    const calls = callsOf(placement);
    await frames(10);
    expect(callsOf(placement)).toBe(calls);
  });

  it('gives no notice in each frame to a card at the line of a wrapped link', async () => {
    const observersOf = spyOnObservers();
    mount(PreviewCardLinks, { trigger: { delay: 0 }, positioner: { side: 'top' } });
    const line = linesOf(document.getElementById('overlap')!)[1]!;
    await userEvent.pointer({
      coords: { x: (line.left + line.right) / 2, y: (line.top + line.bottom) / 2 },
    });
    await waitFor(() => expect(byTestId('positioner').style.opacity).toBe(''));
    const placement = observersOf(byTestId('positioner'));
    expect(placement).toHaveLength(1);
    await frames(6);
    const calls = callsOf(placement);
    await frames(10);
    expect(callsOf(placement)).toBe(calls);
  });
});

describe('the offset parent of an open popup', () => {
  type Page = ReturnType<typeof openInPage>;

  /**
   * A page with an anchor that keeps its place, a bar that a change shows, and the offset parent of
   * the popup after the bar.
   */
  function openInPage({
    direction = 'row',
    parent: parentStyle = 'position: relative; flex: 1',
    fixture = PopoverParts,
    positioner = {},
    popup = 'width: 40px; height: 30px',
  }: {
    direction?: 'row' | 'column';
    parent?: string;
    fixture?: Component;
    positioner?: PlacementProps;
    popup?: string;
  }) {
    const page = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => page.remove());
    page.style.cssText = `display: flex; flex-direction: ${direction}; width: 360px; height: 400px`;
    page.innerHTML = `
      <button style="position: fixed; left: 250px; top: 200px; width: 60px; height: 20px"></button>
      <div hidden style="flex: none; width: 100px; height: 60px"></div>
      <div style="${parentStyle}"></div>`;
    const [anchor, bar, parent] = page.children as unknown as HTMLElement[];
    mount(fixture, {
      root: { defaultOpen: true },
      portal: { to: parent },
      positioner: { anchor, align: 'start', ...positioner },
      popup: { style: popup },
    });
    /** The distance of the popup from its place at the anchor. */
    const distance = () => {
      const from = anchor!.getBoundingClientRect();
      const { left, top, bottom } = byTestId('popup').getBoundingClientRect();
      const isAbove = byTestId('positioner').dataset.side === 'top';
      return {
        x: Math.round(left - from.left),
        y: Math.round(isAbove ? from.top - bottom : top - from.bottom),
      };
    };
    return { anchor: anchor!, bar: bar!, parent: parent!, distance };
  }

  const atAnchor = { x: 0, y: 0 };

  it.each([
    { change: 'a sidebar appears', props: { fixture: MenuParts } },
    { change: 'a banner appears', props: { direction: 'column' as const } },
    {
      change: 'a sidebar appears beside the containing block of a fixed popup',
      props: {
        parent: 'transform: translateX(0); flex: 1',
        positioner: { positionMethod: 'fixed' as const },
      },
    },
    {
      change: 'the containing block of a fixed popup over its anchor, with a viewport, gets higher',
      props: {
        direction: 'column' as const,
        parent: 'transform: translateX(0); flex: none; height: 300px',
        fixture: PopoverViewportParts,
        positioner: { side: 'top' as const, positionMethod: 'fixed' as const },
      },
      act: (parent: HTMLElement) => {
        parent.style.height = '350px';
      },
    },
  ])('$change: the popup is at its anchor in the frame of the resize', async ({ props, act }) => {
    const { bar, parent, distance } = openInPage(props);
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    // An observer that the test makes after the one of the placement runs after it, after its
    // microtasks, so it reads the layout that the frame paints.
    const painted: unknown[] = [];
    const reader = new ResizeObserver(() => painted.push(distance()));
    reader.observe(parent);
    onTestFinished(() => reader.disconnect());
    await frames(3);
    expect(painted).toEqual([atAnchor]);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => {
        if (act) act(parent);
        else bar.hidden = false;
        resolve();
      }),
    );
    await frames(2);
    expect(painted).toEqual([atAnchor, atAnchor]);
  });

  // The browser gives a notice of a move with no resize only after the frame of the move.
  it.each([
    {
      change: 'a banner moves the offset parent',
      props: {
        direction: 'column' as const,
        parent: 'position: relative; flex: none; height: 300px',
      },
      act: ({ bar }: Page) => {
        bar.hidden = false;
      },
    },
    {
      change: 'another element becomes the offset parent',
      props: { parent: 'margin: 30px; flex: none; width: 200px; height: 300px' },
      act: ({ parent }: Page) => {
        parent.style.position = 'relative';
      },
    },
  ])('$change with no resize: the popup goes back to its anchor', async ({ props, act }) => {
    const page = openInPage(props);
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(3);
    expect(page.distance()).toEqual(atAnchor);
    act(page);
    expect(page.distance()).not.toEqual(atAnchor);
    await waitFor(() => expect(page.distance()).toEqual(atAnchor));
  });

  it('with `disableAnchorTracking`, the popup moves with its offset parent', async () => {
    const { bar, distance } = openInPage({ positioner: { disableAnchorTracking: true } });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(3);
    expect(distance()).toEqual(atAnchor);
    bar.hidden = false;
    await frames(5);
    expect(distance()).toEqual({ x: 100, y: 0 });
  });

  it('a popup as wide as the room in an offset parent that gets narrower in each frame has the width of the room in the frame of each change, with no resize loop error for an observer of its content', async () => {
    const errors = collectErrors();
    const { bar, parent } = openInPage({
      parent: 'position: relative; flex: 1; overflow: clip',
      popup: 'width: var(--available-width)',
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    // An observer of the page, as a ScrollArea or a virtual list has.
    const button = byTestId('first');
    button.style.width = '100%';
    const observer = new ResizeObserver(() => {});
    observer.observe(button);
    onTestFinished(() => observer.disconnect());
    const painted: unknown[] = [];
    const reader = new ResizeObserver(() => {
      const room = parent.getBoundingClientRect();
      const { left, right } = byTestId('popup').getBoundingClientRect();
      painted.push([Math.round(left - room.left), Math.round(room.right - right)]);
    });
    reader.observe(parent);
    onTestFinished(() => reader.disconnect());
    await frames(3);
    painted.length = 0;
    bar.style.width = '0px';
    bar.hidden = false;
    for (let width = 5; width <= 50; width += 5) {
      bar.style.width = `${width}px`;
      await waitSingleFrame();
    }
    await frames(2);
    expect(painted).toEqual(Array.from({ length: 10 }, () => [collisionPadding, collisionPadding]));
    expect(errors).toEqual([]);
  });

  it('a place that resizes the offset parent gives no resize loop error', async () => {
    const errors = collectErrors();
    const { anchor, parent } = openInPage({
      parent: 'position: relative; flex: 1; overflow: clip; box-sizing: border-box',
    });
    const style = document.head.appendChild(document.createElement('style'));
    onTestFinished(() => style.remove());
    style.textContent = 'div:has(> [data-side="top"]) { padding-bottom: 10px }';
    // The anchor is deeper than the offset parent.
    parent.append(anchor);
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(3);
    expect(byTestId('positioner').dataset.side).toBe('bottom');
    anchor.style.height = '180px';
    await waitFor(() => expect(byTestId('positioner').dataset.side).toBe('top'));
    await frames(3);
    expect(getComputedStyle(parent).paddingBottom).toBe('10px');
    expect(errors).toEqual([]);
  });
});

describe('a change of `disableAnchorTracking` in an open', () => {
  async function openAtAnchor(disableAnchorTracking: boolean) {
    const anchor = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => anchor.remove());
    anchor.style.cssText = 'position: fixed; left: 50px; top: 100px; width: 60px; height: 20px';
    const positioner = reactive<PlacementProps>({ anchor, disableAnchorTracking });
    mount(PopoverParts, { root: { defaultOpen: true }, positioner });
    await waitFor(() => expect(byTestId('positioner')?.style.opacity).toBe(''));
    await frames(3);
    const top = () => byTestId('popup').getBoundingClientRect().top;
    expect(top()).toBe(120);
    return { anchor, positioner, top };
  }

  it('to `false`, the popup goes to its anchor and then follows it', async () => {
    const { anchor, positioner, top } = await openAtAnchor(true);
    anchor.style.top = '140px';
    await frames(3);
    expect(top()).toBe(120);
    positioner.disableAnchorTracking = false;
    await waitFor(() => expect(top()).toBe(160));
    anchor.style.top = '180px';
    await waitFor(() => expect(top()).toBe(200));
  });

  it('to `true`, the popup stays at its place, also when its anchor moves in the same task', async () => {
    const { anchor, positioner, top } = await openAtAnchor(false);
    positioner.disableAnchorTracking = true;
    anchor.style.top = '140px';
    await frames(5);
    expect(top()).toBe(120);
  });
});

describe('the device pixels of an open popup', () => {
  const sides = ['top', 'bottom', 'left', 'right'] as const;
  const edgeAtAnchor = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;

  /**
   * Opens a popup with a viewport. The place of the anchor and the size of the popup have a fraction
   * of a pixel.
   */
  async function open(
    side: (typeof sides)[number],
    props: { portal?: { to: HTMLElement }; positioner?: PlacementProps } = {},
  ) {
    const anchor = document.body.appendChild(document.createElement('button'));
    onTestFinished(() => anchor.remove());
    anchor.style.cssText =
      'position: fixed; left: 200.3px; top: 150.3px; width: 60px; height: 24px';
    mount(PopoverViewportParts, {
      root: { defaultOpen: true },
      portal: props.portal,
      positioner: {
        anchor,
        side,
        align: 'start',
        collisionAvoidance: { side: 'none' },
        ...props.positioner,
      },
      popup: { style: 'box-sizing: border-box; width: 83.3px; height: 40.3px' },
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(3);
    const popup = byTestId('popup').getBoundingClientRect();
    return {
      popup,
      edge: popup[edgeAtAnchor[side]],
      anchorEdge: anchor.getBoundingClientRect()[side],
    };
  }

  it.each([1, 1.25, 1.5, 2].flatMap((ratio) => sides.map((side) => ({ ratio, side }))))(
    'at a device pixel ratio of $ratio, a popup with a viewport on the side $side has its edge at the device pixel of its anchor, and keeps its size',
    async ({ ratio, side }) => {
      const spy = vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(ratio);
      onTestFinished(() => spy.mockRestore());
      const { popup, edge, anchorEdge } = await open(side);
      expect(edge).toBeCloseTo(Math.round(anchorEdge * ratio) / ratio, 1);
      expect(popup.width).toBeCloseTo(83.3, 1);
      expect(popup.height).toBeCloseTo(40.3, 1);
    },
  );

  it.each(
    [
      {
        // A window has such a size at a device pixel ratio of 1.25 or 1.5.
        box: 'a window with a fraction of a pixel',
        setUp() {
          const { style } = window.frameElement as HTMLElement;
          const { width, height } = style;
          onTestFinished(() => {
            Object.assign(style, { width, height });
          });
          Object.assign(style, { width: '700.5px', height: '500.5px' });
          return {};
        },
      },
      {
        box: 'a zoomed window, with `position: fixed`',
        setUp() {
          const descriptor = Object.getOwnPropertyDescriptor(window, 'visualViewport')!;
          onTestFinished(() => {
            Object.defineProperty(window, 'visualViewport', descriptor);
          });
          const visual = { width: 300, height: 300, offsetLeft: 0, offsetTop: 0, scale: 1.3 };
          Object.defineProperty(window, 'visualViewport', {
            configurable: true,
            value: Object.assign(new EventTarget(), visual),
          });
          return { positioner: { positionMethod: 'fixed' as const } };
        },
      },
      {
        box: 'an offset parent with a border',
        setUp() {
          const to = document.body.appendChild(document.createElement('div'));
          onTestFinished(() => to.remove());
          to.style.cssText = 'position: relative; border: 10px solid; width: 400px; height: 300px';
          return { portal: { to } };
        },
      },
    ].flatMap((box) => (['top', 'left'] as const).map((side) => ({ ...box, side }))),
  )(
    'in $box, a popup with a viewport on the side $side is at its anchor',
    async ({ setUp, side }) => {
      const { edge, anchorEdge } = await open(side, setUp());
      expect(edge).toBeCloseTo(Math.round(anchorEdge), 1);
    },
  );

  it.each([
    { popup: 'a popup', fixture: PopoverParts },
    { popup: 'a popup with a viewport', fixture: PopoverViewportParts },
  ])(
    'the rounding errors of the rectangle of the anchor do not move $popup from one device pixel to another, and do not change `--anchor-width`',
    async ({ fixture }) => {
      let error = 0;
      const anchor = {
        getBoundingClientRect: () =>
          DOMRect.fromRect({ x: 200.5 + error, y: 100, width: 60.25, height: 24 }),
      };
      mount(fixture, {
        root: { defaultOpen: true },
        positioner: { anchor, align: 'start' },
      });
      await waitFor(() => expect(byTestId('popup')).toBeVisible());
      const places: unknown[] = [];
      for (error of [-1e-5, 1e-5]) {
        window.dispatchEvent(new Event('scroll'));
        await frames(2);
        const positioner = byTestId('positioner');
        places.push([
          positioner.getBoundingClientRect().left,
          positioner.style.getPropertyValue('--anchor-width'),
        ]);
      }
      expect(places).toEqual([
        [201, '60px'],
        [201, '60px'],
      ]);
    },
  );
});

describe('the places of an open popup', () => {
  /** Opens a popup, and gives a function that counts its places from the call on. */
  async function openAndCount(
    anchor: Element,
    to: Element,
    positioner: PlacementProps & { style?: string },
  ) {
    let places = 0;
    mount(PopoverParts, {
      root: { defaultOpen: true },
      portal: { to },
      // Each place reads the offset one time.
      positioner: { anchor, alignOffset: () => ((places += 1), 0), ...positioner },
      popup: { style: 'width: 40px; height: 30px' },
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    await frames(5);
    const before = places;
    return () => places - before;
  }

  it.each([
    { popup: 'a popup in a positioned `<body>`', body: 'position: relative', positioner: {} },
    { popup: 'a fixed popup', body: '', positioner: { positionMethod: 'fixed' as const } },
  ])('$popup gets at most two places at each step of a scroll', async ({ body, positioner }) => {
    document.body.style.cssText = body;
    const page = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => {
      window.scrollTo(0, 0);
      page.remove();
      document.body.removeAttribute('style');
    });
    // The rectangles of an element at such a place have a rounding error at each scroll.
    page.style.cssText = 'padding: 200.3px 33.37px; height: 3000px';
    page.innerHTML = '<button>Anchor</button>';
    const count = await openAndCount(page.firstElementChild!, document.body, positioner);
    // The event of the scroll gives one place, and the move of the anchor in the window gives one.
    for (let step = 1; step <= 30; step += 1) {
      window.scrollTo(0, step * 3.7);
      await waitSingleFrame();
    }
    await frames(3);
    expect(count()).toBeGreaterThan(0);
    expect(count()).toBeLessThanOrEqual(60);
  });

  it('a positioner that goes to its new place with a transition gets one place', async () => {
    const page = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => page.remove());
    page.innerHTML = `
      <button style="position: fixed; left: 200px; top: 100px">Anchor</button>
      <div style="position: fixed; left: 0; top: 0; width: 100px; height: 100px"></div>`;
    const [anchor, parent] = page.children as unknown as HTMLElement[];
    const count = await openAndCount(anchor!, parent!, {
      style: 'transition: transform 100ms linear',
    });
    const positioner = byTestId('positioner');
    const { left } = positioner.getBoundingClientRect();
    parent!.style.left = '50px';
    await nextEvent(positioner, 'transitionend');
    await frames(3);
    expect(positioner.getBoundingClientRect().left).toBeCloseTo(left, 0);
    expect(count()).toBe(1);
  });
});

describe('a list that the cap holds at the room on its side', () => {
  const padding = 12;
  const menu = {
    family: 'Menu',
    fixture: MenuParts,
    props: (rows: unknown[], positioner: object) => ({
      root: { defaultOpen: true },
      items: rows,
      positioner,
      popup: { style: availableHeightStyle },
    }),
    row: (index: number) => ({ key: `item-${index}` }),
    keepsSide: false,
    anchorSelector: '[data-testid="trigger"]',
    scrollerSelector: '[data-testid="popup"]',
  };
  const families = [
    {
      family: 'Combobox',
      fixture: ComboboxStatic,
      props: (rows: unknown[], positioner: object) => ({
        root: { defaultOpen: true },
        items: rows,
        positioner,
        popup: { style: availableHeightStyle },
      }),
      row: (index: number) => `Item ${index}`,
      keepsSide: true,
      anchorSelector: '[data-testid="input"]',
      scrollerSelector: '[data-testid="popup"]',
    },
    {
      family: 'Autocomplete',
      fixture: AutocompleteParts,
      props: (rows: unknown[], positioner: object) => ({
        root: { defaultOpen: true },
        items: rows,
        positioner,
        list: { style: availableHeightStyle },
      }),
      row: (index: number) => `Item ${index}`,
      keepsSide: true,
      anchorSelector: '[data-testid="input"]',
      scrollerSelector: '[data-testid="list"]',
    },
    menu,
    {
      family: 'Menu with a filter',
      fixture: MenuFilterTree,
      props: (rows: unknown[], positioner: object) => ({
        root: { defaultOpen: true },
        entries: rows,
        positioner,
        popup: { style: availableHeightStyle },
      }),
      row: (index: number) => ({ key: `item-${index}` }),
      keepsSide: true,
      anchorSelector: '[data-testid="trigger"]',
      scrollerSelector: '[data-testid="popup"]',
    },
    {
      family: 'Popover',
      fixture: PopoverFilter,
      props: (rows: unknown[], positioner: object) => ({
        root: { defaultOpen: true },
        triggers: [{ id: 'trigger', rows }],
        positioner,
        popup: { style: availableHeightStyle },
      }),
      row: (index: number) => `Item ${index}`,
      keepsSide: true,
      anchorSelector: '#trigger',
      scrollerSelector: '[data-testid="popup"]',
    },
  ];
  const rowSelector = '[role="option"], [role="menuitem"], [data-row]';
  const places = [
    { side: 'bottom', opposite: 'top', style: 'position: fixed; bottom: 80px; left: 20px' },
    { side: 'top', opposite: 'bottom', style: 'position: fixed; top: 80px; left: 20px' },
  ] as const;

  const positioner = () => byTestId('popup').parentElement!;
  const expectInside = () => {
    const list = positioner().getBoundingClientRect();
    expect(list.top).toBeGreaterThanOrEqual(padding - 0.5);
    expect(list.bottom).toBeLessThanOrEqual(innerHeight - padding + 0.5);
    expect(list.left).toBeGreaterThanOrEqual(padding - 0.5);
    expect(list.right).toBeLessThanOrEqual(innerWidth - padding + 0.5);
  };

  async function openList({
    fixture,
    props,
    row,
    anchorSelector,
    scrollerSelector,
    side,
    style,
  }: (typeof families)[number] & (typeof places)[number]) {
    const rows = reactive<unknown[]>([row(0)]);
    // Popover has another default of `collisionAvoidance` than the other families.
    const positionerProps = reactive<PlacementProps>({
      side,
      collisionPadding: padding,
      collisionAvoidance: { fallbackAxisSide: 'none' },
    });
    const { root } = mount(fixture, props(rows, positionerProps));
    root.style.cssText = style;
    const anchor = () => document.querySelector(anchorSelector)!.getBoundingClientRect();
    const scroller = () => document.querySelector<HTMLElement>(scrollerSelector)!;
    const room = (edge: 'top' | 'bottom') =>
      edge === 'bottom' ? innerHeight - anchor().bottom - padding : anchor().top - padding;
    const gap = (edge: 'top' | 'bottom' | 'right') => {
      const list = positioner().getBoundingClientRect();
      if (edge === 'right') return list.left - anchor().right;
      return edge === 'bottom' ? list.top - anchor().bottom : anchor().top - list.bottom;
    };

    await waitFor(() => expect(positioner()).toHaveAttribute('data-side', side));
    await waitFor(() => expect(gap(side)).toBeCloseTo(0, 0));
    // A filter puts its input in the popup, above the rows.
    const rowHeight = document.querySelector(rowSelector)!.getBoundingClientRect().height;
    const fixedHeight = positioner().getBoundingClientRect().height - rowHeight;
    return { rows, positionerProps, scroller, room, gap, rowHeight, fixedHeight };
  }

  it.each(families.flatMap((family) => places.map((place) => ({ ...family, ...place }))))(
    '$family: a list on the $side of its anchor moves to the $opposite when rows grow it past the room',
    async (list) => {
      const { row, keepsSide, side, opposite } = list;
      const { rows, scroller, room, gap, rowHeight, fixedHeight } = await openList(list);
      const wanted = Math.ceil((room(side) - fixedHeight) / rowHeight) + 1;
      expect(fixedHeight + wanted * rowHeight).toBeGreaterThan(room(side));
      expect(fixedHeight + wanted * rowHeight).toBeLessThan(room(opposite));

      // The rows come in the frames of a search that gets more results.
      for (let index = 1; index < wanted; index += 1) {
        rows.push(row(index));
        await waitSingleFrame();
      }
      await waitFor(() => expect(positioner()).toHaveAttribute('data-side', opposite));
      await waitFor(() => expect(gap(opposite)).toBeCloseTo(0, 0));
      await waitFor(() =>
        expect(positioner().getBoundingClientRect().height).toBeCloseTo(
          fixedHeight + wanted * rowHeight,
          0,
        ),
      );
      expect(scroller().scrollHeight).toBeLessThanOrEqual(scroller().clientHeight);
      expectInside();

      // More rows than the room on the new side hold the list there, and it does not flip back.
      const many = Math.ceil((room(opposite) - fixedHeight) / rowHeight) + 5;
      for (let index = wanted; index < many; index += 1) rows.push(row(index));
      await waitFor(() =>
        expect(positioner().getBoundingClientRect().height).toBeCloseTo(room(opposite), 0),
      );
      for (let frame = 0; frame < 5; frame += 1) await waitSingleFrame();
      expect(positioner()).toHaveAttribute('data-side', opposite);
      expect(scroller().scrollHeight).toBeGreaterThan(scroller().clientHeight);
      expectInside();

      // A list that keeps its side does not flip back when the rows go. Another list goes back to
      // the side that it prefers.
      rows.splice(1);
      await waitFor(() =>
        expect(positioner().getBoundingClientRect().height).toBeCloseTo(fixedHeight + rowHeight, 0),
      );
      if (keepsSide) {
        for (let frame = 0; frame < 5; frame += 1) await waitSingleFrame();
        expect(positioner()).toHaveAttribute('data-side', opposite);
      } else {
        await waitFor(() => expect(positioner()).toHaveAttribute('data-side', side));
      }
    },
  );

  it.each(families)(
    '$family: a list under its anchor that gets more rows than both sides in one update goes above',
    async (family) => {
      const { rows, scroller, room, gap, rowHeight } = await openList({
        ...family,
        ...places[0],
      });
      const more = Math.ceil(Math.max(room('top'), room('bottom')) / rowHeight);
      rows.push(...Array.from({ length: more }, (_, index) => family.row(index + 1)));

      await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'top'));
      await waitFor(() =>
        expect(positioner().getBoundingClientRect().height).toBeCloseTo(room('top'), 0),
      );
      await waitFor(() => expect(scroller().scrollHeight).toBeGreaterThan(scroller().clientHeight));
      await waitFor(() => expect(gap('top')).toBeCloseTo(0, 0));
      expectInside();

      for (let frame = 0; frame < 5; frame += 1) await waitSingleFrame();
      expect(positioner()).toHaveAttribute('data-side', 'top');
      expect(gap('top')).toBeCloseTo(0, 0);
    },
  );

  it.each(families.filter((family) => family.keepsSide))(
    '$family: a new `align` places a list on the side that it prefers, with that alignment',
    async (family) => {
      const list = await openList({ ...family, ...places[0] });
      const { rows, positionerProps, room, gap, rowHeight, fixedHeight } = list;
      const wanted = Math.ceil((room('bottom') - fixedHeight) / rowHeight) + 1;
      for (let index = 1; index < wanted; index += 1) rows.push(family.row(index));
      await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'top'));
      rows.splice(1);
      await waitFor(() =>
        expect(positioner().getBoundingClientRect().height).toBeCloseTo(fixedHeight + rowHeight, 0),
      );
      for (let frame = 0; frame < 5; frame += 1) await waitSingleFrame();
      expect(positioner()).toHaveAttribute('data-side', 'top');

      // The trigger of the menu stands after an input, so `start` has no room where inputs are wide.
      const align = positioner().dataset.align === 'start' ? 'center' : 'end';
      positionerProps.align = align;
      await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'bottom'));
      expect(positioner()).toHaveAttribute('data-align', align);
      expect(gap('bottom')).toBeCloseTo(0, 0);
    },
  );

  async function expectSideToHold(side: 'top' | 'right') {
    expectInside();
    for (let frame = 0; frame < 5; frame += 1) await waitSingleFrame();
    expect(positioner()).toHaveAttribute('data-side', side);
  }

  // In Firefox, `scrollHeight` can exceed the height of the rows by 1 px.
  const menuHeight = () => byTestId('list').offsetHeight;

  it.each(['center', 'start', 'end'])(
    'Menu: a list with %s alignment goes above its anchor when the text wraps at the anchor width',
    async (align) => {
      const text =
        'one two three four five six seven eight nine ten eleven twelve thirteen fourteen';
      mount(MenuParts, {
        root: { defaultOpen: true },
        trigger: { style: 'position: fixed; bottom: 80px; right: 25px; width: 90px; height: 20px' },
        items: [{ key: 'item', text }],
        positioner: { side: 'bottom', align, collisionPadding: padding },
        popup: {
          style: `${availableHeightStyle}; width: var(--anchor-width, 290px); line-height: 20px; white-space: normal`,
        },
      });
      const anchor = byTestId('trigger').getBoundingClientRect();
      const popup = () => byTestId('popup');
      await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'top'));
      await waitFor(() =>
        expect(popup().getBoundingClientRect().width).toBeCloseTo(anchor.width, 0),
      );
      await waitFor(() =>
        expect(popup().clientHeight).toBeGreaterThan(innerHeight - anchor.bottom - padding),
      );
      await waitFor(() => expect(menuHeight()).toBe(popup().clientHeight));
      await waitFor(() =>
        expect(positioner().getBoundingClientRect().bottom).toBeCloseTo(anchor.top, 0),
      );
      await expectSideToHold('top');
    },
  );

  async function growMenu(options: PlacementProps) {
    const list = await openList({
      ...menu,
      ...places[0],
      props: (items, positioner) => ({
        ...menu.props(items, { ...positioner, ...options }),
        trigger: { style: 'position: fixed; bottom: 80px; left: 125px; width: 90px; height: 20px' },
        popup: { style: `${availableHeightStyle}; width: 120px; line-height: 20px` },
      }),
    });
    const { rows, scroller, rowHeight } = list;
    await waitFor(() => expect(menuHeight()).toBe(scroller().clientHeight));
    const more = Math.ceil(innerHeight / rowHeight);
    rows.push(...Array.from({ length: more }, (_, index) => menu.row(index + 1)));
    return list;
  }

  it('Menu: a list under its anchor moves to the right when it grows past the room above and below', async () => {
    // Menu sets `fallbackAxisSide` to `none`. An empty object selects the default of `usePlacement`.
    const { scroller, gap } = await growMenu({ collisionAvoidance: {} });
    await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'right'));
    await waitFor(() => expect(gap('right')).toBeCloseTo(0, 0));
    await waitFor(() =>
      expect(positioner().getBoundingClientRect().height).toBeCloseTo(innerHeight - 2 * padding, 0),
    );
    await waitFor(() => expect(menuHeight()).toBeGreaterThan(scroller().clientHeight));
    await expectSideToHold('right');
  });

  it('Menu: a list under its anchor goes above when more rows increase its side offset', async () => {
    const topAlignments = new Set<string>();
    const { scroller, room, gap } = await growMenu({
      align: 'start',
      sideOffset: ({ side, align, positioner }) => {
        if (side === 'top') topAlignments.add(align);
        return positioner.height > 200 ? 10 : 0;
      },
    });
    const expectAbove = async () => {
      await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'top'));
      await waitFor(() => expect(gap('top')).toBeCloseTo(10, 0));
      await waitFor(() =>
        expect(positioner().getBoundingClientRect().height).toBeCloseTo(room('top') - 10, 0),
      );
      await waitFor(() => expect(menuHeight()).toBeGreaterThan(scroller().clientHeight));
      await expectSideToHold('top');
    };
    await expectAbove();

    // With more room above, `top-start` fits at the new limit. `flip()` need not try `top-end`.
    topAlignments.clear();
    byTestId('trigger').style.bottom = '60px';
    await expectAbove();
    expect(topAlignments).toEqual(new Set(['start']));
  });

  it('Menu: a right-to-left list on the inline end of its anchor moves to the inline start when it grows past the room', async () => {
    const anchor = document.body.appendChild(document.createElement('div'));
    anchor.style.cssText = 'position: fixed; top: 300px; left: 60px; width: 20px; height: 20px';
    onTestFinished(() => anchor.remove());
    const items = reactive([{ key: 'item', attrs: { style: 'width: 20px' } }]);
    mount(MenuParts, {
      root: { defaultOpen: true },
      items,
      positioner: {
        dir: 'rtl',
        side: 'inline-end',
        anchor: () => anchor,
        collisionPadding: padding,
      },
      popup: { style: 'max-width: var(--available-width); overflow: auto' },
    });
    const positioner = () => byTestId('positioner');
    await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'inline-end'));
    // In right-to-left text, the inline end is on the left.
    const { left, right } = anchor.getBoundingClientRect();
    await waitFor(() => expect(positioner().getBoundingClientRect().right).toBeCloseTo(left, 0));
    const wanted = 100;
    expect(wanted).toBeGreaterThan(left - padding);
    expect(wanted).toBeLessThan(innerWidth - right - padding);

    items[0]!.attrs.style = `width: ${wanted}px`;
    await waitFor(() => expect(positioner()).toHaveAttribute('data-side', 'inline-start'));
    await waitFor(() => expect(positioner().getBoundingClientRect().left).toBeCloseTo(right, 0));
    await waitFor(() => expect(positioner().getBoundingClientRect().width).toBeCloseTo(wanted, 0));
    const popup = byTestId('popup');
    expect(popup.scrollWidth).toBeLessThanOrEqual(popup.clientWidth);
    expect(positioner().getBoundingClientRect().right).toBeLessThanOrEqual(
      innerWidth - padding + 0.5,
    );
  });
});

describe('a popup that `shift()` holds at the edge of the boundary', () => {
  // `alignOffset` runs once in each run of the middleware. `flip()` runs the middleware again for
  // each placement that it tries.
  const place = async (anchorStyle: string, positioner: object) => {
    let calls = 0;
    const anchor = document.body.appendChild(document.createElement('div'));
    anchor.style.cssText = `position: fixed; width: 20px; height: 20px; ${anchorStyle}`;
    onTestFinished(() => anchor.remove());
    const { unmount } = mount(PopoverParts, {
      root: { defaultOpen: true },
      positioner: {
        side: 'bottom',
        anchor: () => anchor,
        alignOffset: () => {
          calls += 1;
          return 0;
        },
        ...positioner,
      },
      popup: { style: 'width: 300px; height: 60px' },
    });
    await waitFor(() => expect(byTestId('popup')).toBeVisible());
    for (let frame = 0; frame < 10; frame += 1) await waitSingleFrame();
    const placed = byTestId('popup').parentElement!;
    const result = {
      calls,
      side: placed.getAttribute('data-side'),
      rect: placed.getBoundingClientRect(),
    };
    unmount();
    return result;
  };

  it('runs the middleware as often as a popup that has room', async () => {
    const atEdge = await place('top: 300px; left: 0', {});
    const withRoom = await place('top: 300px; left: 190px', {});
    expect(atEdge.rect.left).toBeCloseTo(5, 0);
    expect(withRoom.rect.left).toBeGreaterThan(40);
    expect(atEdge.calls).toBe(withRoom.calls);
  });

  it('with `sticky`, keeps its side and runs the middleware as often as a popup that has room', async () => {
    const sticky = { align: 'center', sticky: true };
    const atEdge = await place(`top: ${innerHeight - 40}px; left: 190px`, sticky);
    const withRoom = await place('top: 300px; left: 190px', sticky);
    expect(atEdge.side).toBe('bottom');
    expect(atEdge.rect.bottom).toBeCloseTo(innerHeight - 5, 0);
    expect(atEdge.calls).toBe(withRoom.calls);
  });
});
