import { shallowRef, watch, type Ref, type ShallowRef } from 'vue';
import { addEventListener } from '../common/addEventListener';
import { isElement } from '../common/element';
import { getAnimations } from '../common/getAnimations';
import { mergeCleanups } from '../common/mergeCleanups';
import { ownerDocument, ownerWindow } from '../common/owner';
import { activeElement } from '../common/shadowDom';
import { useTimeout } from '../common/useTimeout';
import { isInPopup, layerOf } from './layer';
import type { PopupRoot } from './root';

type Point = { x: number; y: number };

// A press in this time after a hover open keeps the popup open, as after a press.
const PATIENT_PRESS = 500;
// The pointer that stops in the triangle to the popup for this time closes the popup.
const REST_IN_TRIANGLE = 40;

/** What the triggers of one root share. */
interface RootHover {
  /** The pointer moves in the triangle to the popup. No other trigger of the root opens by hover. */
  readonly crossing: ShallowRef<boolean>;
  /**
   * The trigger whose popup is open tests the point, and starts a crossing for a point in the
   * triangle to the popup. Another trigger gets its `pointerenter` before the `pointermove` of the
   * same input, so it asks with the point of that event.
   */
  approach?: ((point: Point) => boolean) | undefined;
}
const hovers = new WeakMap<PopupRoot, RootHover>();

function hoverOf(root: PopupRoot) {
  let hover = hovers.get(root);
  if (!hover) {
    hover = { crossing: shallowRef(false) };
    hovers.set(root, hover);
  }
  return hover;
}

/**
 * Opens a popup when a mouse rests on its trigger, and closes it when the pointer leaves the
 * trigger and the popup. The pointer can cross the space between them in the triangle from its
 * last point on the trigger to the near edge of the popup. A popup that no hover and no press opened
 * closes only when the pointer leaves its trigger.
 */
export function usePopupHover(
  root: () => PopupRoot | null,
  options: {
    trigger: Readonly<Ref<HTMLElement | null>>;
    enabled: () => boolean;
    delay: () => number;
    closeDelay: () => number;
    /**
     * The pointer can cross the space to the popup in the triangle. A popup that takes no hover has
     * `pointer-events: none` on its positioner.
     * @default () => true
     */
    hoverablePopup?: () => boolean;
    /** A hover also opens on a trigger element that is `:disabled` or has `aria-disabled`. */
    openOnDisabled?: boolean;
    /**
     * The pointer of a `pointerover` is on a trigger in this trigger. The hover then waits for no
     * open, and a popup that the hover opened for this trigger closes at once.
     */
    inner?: (event: PointerEvent) => boolean;
    /** A pointer that leaves closes the popup. */
    closes?: () => boolean;
    /**
     * The delay starts at the first `pointermove` that the check accepts, and the open comes at its
     * end, also while the pointer moves.
     */
    startOnMove?: (event: PointerEvent) => boolean;
    /** The caller closes the popup for a pointer on this element outside the triangle. */
    passOn?: (element: Element) => boolean;
    /** After the pointer was in the popup, a pointer that leaves closes nothing. */
    stayAfterEnter?: boolean;
  },
) {
  const openTimer = useTimeout();
  const closeTimer = useTimeout();
  const restTimer = useTimeout();
  let hoverOpen: { pointerId: number; time: number } | undefined;
  /** The pointer is on a trigger in this trigger. */
  let onInner = false;
  // The `pointerenter` of the pointer that is on the trigger.
  let entered: PointerEvent | null = null;
  // The last point of the pointer on this trigger, from its own events: a `pointerleave` can come
  // with the point of a new layout.
  let last: Point | null = null;
  // The crossing watcher opens the trigger after the crossing, with no new test of the triangle.
  let afterCrossing = false;

  // The pointer closes a popup that is open for this trigger, unless a press opened or kept it.
  const closedBy = () => {
    const current = root();
    const trigger = options.trigger.value;
    if (
      !options.enabled() ||
      !trigger ||
      !current?.open ||
      current.reason === 'trigger-press' ||
      current.activeTrigger !== trigger
    ) {
      return null;
    }
    return current.reason === 'trigger-hover' ? 'hover' : 'trigger';
  };

  watch(
    () => root()?.closeRequests,
    () => openTimer.clear(),
  );

  // The time of a hover open holds until the close. When the `open` prop closes the popup and opens
  // it again, a press keeps it open.
  watch(
    () => !!root()?.open,
    (open) => {
      if (open || !hoverOpen) return;
      if (root()?.reason) hoverOpen = undefined;
      else hoverOpen.time = Infinity;
    },
    { flush: 'sync' },
  );

  function openAt(event: PointerEvent) {
    const element = options.trigger.value;
    const current = root();
    // A toolbar item keeps the focus with `aria-disabled`, and a fieldset can disable the trigger
    // in the delay.
    if (!element || !current || !options.enabled()) return;
    if (
      !options.openOnDisabled &&
      (element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true')
    ) {
      return;
    }
    // A pointer that moves to the popup of another trigger in the triangle opens nothing. The
    // watcher of the crossing opens this trigger when the pointer leaves the triangle on it, or
    // rests there.
    if (
      current.activeTrigger !== element &&
      (hoverOf(current).crossing.value ||
        (!afterCrossing && hoverOf(current).approach?.({ x: event.clientX, y: event.clientY })))
    ) {
      return;
    }
    // The time starts at the accepted request: a controlled root opens later, when its parent
    // writes the `open` prop.
    const details = current.request(true, 'trigger-hover', event, element);
    if (!details.isCanceled) {
      // The clock of an event is not the clock of `performance.now()` in jsdom.
      const { timeStamp } = new (ownerWindow(element).Event)('open');
      hoverOpen = { pointerId: event.pointerId, time: timeStamp };
    }
  }

  function startOpen(event: PointerEvent, current: PopupRoot) {
    if (opensAtOnce(current)) {
      openTimer.clear();
      openAt(event);
      return;
    }
    openTimer.start(options.delay(), () => openAt(event));
  }

  // A touch that rests for the delay would open the popup, and the click at its end would close it.
  // A popup that is open for this trigger keeps the time of its open, for the press after it. A
  // popup that code opened with no active trigger stays where it is.
  function onPointerenter(event: PointerEvent) {
    const current = root();
    entered = event;
    if (!afterCrossing) last = { x: event.clientX, y: event.clientY };
    if (
      options.startOnMove ||
      !current ||
      !options.enabled() ||
      event.pointerType === 'touch' ||
      onInner ||
      (current.open &&
        (current.activeTriggerId === null || current.activeTrigger === options.trigger.value))
    ) {
      return;
    }
    startOpen(event, current);
  }

  // The delay starts again while the pointer moves: the pointer rests on the trigger.
  function onPointermove(event: PointerEvent) {
    last = { x: event.clientX, y: event.clientY };
    const current = root();
    if (!current) return;
    if (!options.startOnMove) {
      if (openTimer.isStarted()) startOpen(event, current);
      return;
    }
    if (openTimer.isStarted() || !options.enabled() || event.pointerType === 'touch') return;
    if (options.startOnMove(event)) startOpen(event, current);
  }

  function onPointerleave() {
    entered = null;
    openTimer.clear();
  }

  const crosses = () => {
    const current = root();
    return !!current && hoverOf(current).crossing.value;
  };
  watch(
    crosses,
    (crossing) => {
      if (crossing || !entered) return;
      afterCrossing = true;
      onPointerenter(entered);
      afterCrossing = false;
    },
    { flush: 'sync' },
  );

  // A trigger in this trigger gets the `pointerover` first, and this trigger gets the same event.
  // The pointer that comes back to the rest of this trigger sends no `pointerenter`.
  function onPointerover(event: PointerEvent) {
    const wasInner = onInner;
    onInner = !!options.inner?.(event);
    if (onInner) {
      openTimer.clear();
      if (closedBy() === 'hover') root()?.request(false, 'trigger-hover', event);
    } else if (wasInner) {
      onPointerenter(event);
    }
  }

  // While the popup is open for this trigger, one listener of the document follows the pointer.
  let from: Point | null = null;
  let over: 'trigger' | 'popup' | 'outside' = 'trigger';
  let enteredPopup = false;
  // The last press in the popup was on an element with `aria-haspopup`, such as a menu trigger. The
  // popup then stays open as after a press, until it closes.
  let pressedOpener = false;
  watch(closedBy, (by, _, onCleanup) => {
    const current = root();
    if (!by || !current) return;
    const doc = ownerDocument(options.trigger.value);
    const byHover = by === 'hover';
    // The pointer of a popup that no hover opened can be anywhere.
    over = byHover ? 'trigger' : 'outside';
    from = null;
    enteredPopup = false;
    pressedOpener = false;
    // The trigger can have another root at the cleanup, with a new `handle`.
    const shared = hoverOf(current);
    shared.approach = approach;
    onCleanup(
      mergeCleanups(
        addEventListener(doc, 'pointermove', (event) => follow(event, byHover), true),
        addEventListener(doc, 'pointerdown', onPress, true),
        byHover &&
          addEventListener(doc.documentElement, 'pointerleave', (event) => {
            // A touch can leave the page while the mouse stays on the trigger
            // (test/measurements/popup.test.ts).
            if (hoverOpen && event.pointerId !== hoverOpen.pointerId) return;
            if (!enteredPopup || !options.stayAfterEnter) close();
          }),
        closeTimer.clear,
        restTimer.clear,
        () => {
          shared.crossing.value = false;
          if (shared.approach === approach) shared.approach = undefined;
        },
      ),
    );
  });

  // The point of another trigger is in the triangle from the last point on this trigger to the
  // popup. This trigger then follows a crossing, as at a `pointermove` in the triangle: the next move
  // or a rest of 40 ms ends it. A point equal to the apex, such as after a layout change under a
  // still pointer, is in the triangle.
  function approach(point: Point) {
    if (enteredPopup && options.stayAfterEnter) return false;
    const popup = root()?.popup;
    if (!(options.hoverablePopup?.() ?? true) || !popup || over === 'popup') return false;
    const apex = over === 'trigger' ? last : from;
    if (!apex || !isInTriangle(point, apex, popup)) return false;
    from = apex;
    over = 'outside';
    cross(() => false);
    return true;
  }

  /** The pointer is in the triangle. The next move or a rest ends the crossing. */
  function cross(passesOn: () => boolean) {
    setCrossing(true);
    restTimer.start(REST_IN_TRIANGLE, () => {
      // `passOn` reads the crossing.
      const passed = passesOn();
      setCrossing(false);
      if (!passed) close();
    });
  }

  function setCrossing(crossing: boolean) {
    const current = root();
    if (current) hoverOf(current).crossing.value = crossing;
  }

  function follow(event: PointerEvent, byHover: boolean) {
    const trigger = options.trigger.value;
    // At the document, a move in a shadow tree has the host of the tree as its target. The path
    // has the element under the pointer and each of its ancestors.
    const path = event.composedPath().filter(isElement);
    const passesOn = () => path.some((element) => !!options.passOn?.(element));
    const point = { x: event.clientX, y: event.clientY };
    const current = root();
    const layer = current && layerOf(current);
    restTimer.clear();
    if (trigger && path.includes(trigger)) {
      over = 'trigger';
      setCrossing(false);
      closeTimer.clear();
      return;
    }
    if (layer && path.some((element) => isInPopup(layer, element))) {
      over = 'popup';
      enteredPopup = true;
      setCrossing(false);
      closeTimer.clear();
      if (!byHover) from = null;
      return;
    }
    // The first point outside the trigger is always in a triangle from that point.
    if (over === 'trigger') from = last;
    over = 'outside';
    if (!byHover && !from) return;
    if (enteredPopup && options.stayAfterEnter) return;
    const popup = current?.popup;
    const hoverable = options.hoverablePopup?.() ?? true;
    if (hoverable && from && popup && isInTriangle(point, from, popup)) {
      cross(passesOn);
      return;
    }
    from = null;
    // Another trigger under the pointer starts its open before this close.
    setCrossing(false);
    if (!passesOn()) close();
  }

  function onPress(event: PointerEvent) {
    const popup = root()?.popup;
    const target = event.composedPath()[0] as Node;
    if (!popup || target.nodeType !== Node.ELEMENT_NODE || !popup.contains(target)) return;
    const opener = (target as Element).closest('[aria-haspopup]:not([aria-haspopup="false"])');
    pressedOpener = !!opener && popup.contains(opener);
  }

  function close() {
    if (closeTimer.isStarted() || pressedOpener || options.closes?.() === false) return;
    // The timer stops when a press keeps the popup open or the popup moves to another trigger.
    closeTimer.start(options.closeDelay(), () =>
      root()?.request(false, 'trigger-hover', new Event('vase-ui')),
    );
  }

  return {
    listeners: { onPointerenter, onPointermove, onPointerleave, onPointerover },
    /** The pointer moves in the triangle toward the popup that a hover opened. */
    get inTriangle() {
      return crosses();
    },
    /**
     * The point is in the triangle to the open popup, as for the triggers of its root: a trigger of
     * another root, such as a sibling submenu, asks at its own event.
     */
    approaches(point: Point) {
      const current = root();
      return !!current && !!hoverOf(current).approach?.(point);
    },
    closesAtPress(event: Event) {
      const reason = root()?.reason;
      if (reason ? reason !== 'trigger-hover' : !hoverOpen) return true;
      return !!hoverOpen && event.timeStamp - hoverOpen.time >= PATIENT_PRESS;
    },
  };
}

/**
 * Opens the popup after `delay` when its trigger gets the focus of a key, and closes it when the
 * focus leaves the trigger and the popup. A press gives a button and a link no `:focus-visible`
 * (test/measurements/tooltip.test.ts, test/measurements/preview-card.test.ts).
 */
export function useOpenOnFocus(
  root: () => PopupRoot | null,
  options: {
    element: Readonly<Ref<HTMLElement | null>>;
    /**
     * The time from the focus to the open. A popup that is open for another trigger moves at once.
     * @default () => 0
     */
    delay?: () => number;
    /** The trigger opens nothing. */
    disabled?: () => boolean;
    /** The focus event comes from a trigger in this trigger. */
    inner?: (event: FocusEvent) => boolean;
    /**
     * The focus of the trigger opens nothing, until the focus leaves the trigger. A window that
     * loses the focus while the popup is closed sets it, so a popup that Escape closed stays closed
     * when the window gets the focus back. The caller can also set it, as after a press. A text
     * field matches `:focus-visible` at each focus.
     */
    blocked?: { value: boolean };
  },
) {
  const openTimer = useTimeout();
  const later = useTimeout();
  const blocked = options.blocked ?? { value: false };

  function onFocusin(event: FocusEvent) {
    const current = root();
    const element = options.element.value;
    if (!current || !element || options.disabled?.() || blocked.value) return;
    if (options.inner?.(event) || !(event.target as Element).matches(':focus-visible')) return;
    const open = () => root()?.request(true, 'trigger-focus', event, element);
    const delay = options.delay?.() ?? 0;
    if (current.open || delay === 0) open();
    else openTimer.start(delay, open);
  }

  // The focus stays in the popup: in its popup, or on another trigger of the root.
  function staysInside(current: PopupRoot, target: Element) {
    const layer = layerOf(current);
    return (
      options.element.value?.contains(target) ||
      (!!layer && isInPopup(layer, target)) ||
      current.triggers.some((trigger) => !trigger.disabled && trigger.element?.contains(target))
    );
  }

  function close(event: FocusEvent) {
    const current = root();
    if (current?.open && current.activeTrigger === options.element.value) {
      current.request(false, 'trigger-focus', event);
    }
  }

  function onFocusout(event: FocusEvent) {
    openTimer.clear();
    const current = root();
    const element = options.element.value;
    if (!current || !element) return;
    const related = event.relatedTarget as Element | null;
    if (related && !related.shadowRoot) {
      if (!staysInside(current, related)) {
        blocked.value = false;
        close(event);
      }
      return;
    }
    // A focus that moves into a shadow tree has the host as its related target. When a window loses
    // the focus, Chromium and Firefox send `focusout` with no related target, and the trigger stays
    // the active element. WebKit sends no `focusout`. A press on an element with no tab stop moves
    // the focus to `<body>` (test/measurements/tooltip.test.ts). So the trigger reads the focused
    // element one task later.
    const doc = ownerDocument(element);
    later.start(0, () => {
      // Chromium sends `focusout` to a focused link that Vue removes
      // (test/measurements/preview-card.test.ts).
      if (!element.isConnected) return;
      const focused = activeElement(doc);
      if (focused === element) {
        if (!current.open) blocked.value = true;
        return;
      }
      if (focused && staysInside(current, focused)) return;
      blocked.value = false;
      close(event);
    });
  }

  return { listeners: { onFocusin, onFocusout } };
}

/**
 * A hover opens the popup with no delay while the popup is open for another trigger, and while it
 * leaves after a hover close. A kept popup leaves while an animation of its element runs. An
 * animation that ended and fills forwards does not run (test/measurements/preview-card.test.ts).
 */
function opensAtOnce(root: PopupRoot) {
  if (root.open) return true;
  if (root.reason !== 'trigger-hover') return false;
  return (
    root.leaving || getAnimations(root.popup).some((animation) => animation.playState === 'running')
  );
}

// The point is in a triangle from the last point on the trigger to an edge of the popup that faces
// that point. The popup can cover the edge of the trigger: with a negative `sideOffset`, and at a
// place on a whole device pixel.
function isInTriangle(point: Point, from: Point, popup: Element) {
  const { left, top, right, bottom } = popup.getBoundingClientRect();
  const side = (p: Point, q: Point, r: Point) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const isToward = (a: Point, b: Point) => {
    const d1 = side(from, a, point);
    const d2 = side(a, b, point);
    const d3 = side(b, from, point);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  return (
    (from.y < top && isToward({ x: left, y: top }, { x: right, y: top })) ||
    (from.y > bottom && isToward({ x: left, y: bottom }, { x: right, y: bottom })) ||
    (from.x < left && isToward({ x: left, y: top }, { x: left, y: bottom })) ||
    (from.x > right && isToward({ x: right, y: top }, { x: right, y: bottom }))
  );
}
