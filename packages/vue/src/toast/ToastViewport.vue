<script setup lang="ts">
import { computed, inject, mergeProps, onBeforeUnmount, shallowRef, useAttrs, watch } from 'vue';
import { checkVisibility } from '../common/checkVisibility';
import { useElement, type ElementSlotProps } from '../common/element';
import { f6Loops } from '../common/f6';
import { useIsHydrated } from '../common/hydration';
import { activeElement, contains } from '../common/shadowDom';
import { tabbables } from '../common/tabbable';
import { visuallyHidden } from '../common/visuallyHidden';
import { isComposing, shadowRootsOf } from '../popup/layer';
import { injectToastProvider, toastPortalKey, useToastRegion } from './provider';
import type { ToastViewportProps, ToastViewportState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<ToastViewportProps>();
defineSlots<{
  default?(scope: { state: ToastViewportState }): unknown;
  element?(scope: ElementSlotProps<ToastViewportState>): unknown;
}>();

const provider = injectToastProvider('<Toast.Viewport>');
const portal = inject(toastPortalKey, () => null);
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
useToastRegion(element);
const mounted = useIsHydrated();
/** The element that had the focus before F6, and the event of that F6. */
const origin = shallowRef<{ element: Element; event: KeyboardEvent } | null>(null);
/** The element that had the focus before the focus came into the viewport from outside. */
let entry: Element | null = null;
/**
 * The active element when the window lost the focus. When the window gets the focus back, Chromium
 * and Firefox send it `focusin` with no related target (test/measurements/tooltip.test.ts). That
 * focus does not come into the viewport from outside.
 */
let activeAtWindowBlur: Element | null = null;
/** The `timeStamp` of the last `focus` event of the window, until the viewport gets a focus. */
let windowFocusTime = -Infinity;
/** The Tab key that the page got in this task. */
let tabKey: KeyboardEvent | null = null;

/** Gives `true` when the focus is outside the viewport. The viewport then has no origin. */
function hasLeft(viewport: HTMLElement) {
  const outside = !contains(viewport, activeElement(viewport.ownerDocument));
  if (outside) origin.value = null;
  return outside;
}

/**
 * Moves the focus to the target, which is the origin for a key. Gives `true` when the focus is then
 * outside the viewport.
 */
function returnFocus(target: Element | null = origin.value?.element ?? null) {
  const viewport = element.value;
  if (!target || !viewport) return false;
  const doc = viewport.ownerDocument;
  if (target === doc.body) (activeElement(doc) as HTMLElement | null)?.blur();
  else (target as HTMLElement).focus({ preventScroll: true });
  return hasLeft(viewport);
}

/**
 * Moves the focus to no element. An element that leaves the document with the focus keeps the place
 * of the next Tab. After a `blur()`, Tab in WebKit starts again at the top of the page
 * (test/measurements/toast.test.ts).
 */
function dropFocus(viewport: HTMLElement) {
  const leaving = viewport.ownerDocument.createElement('span');
  leaving.tabIndex = -1;
  viewport.prepend(leaving);
  leaving.focus({ preventScroll: true });
  leaving.remove();
  origin.value = null;
  // Firefox and WebKit send no `focusout` when the focused element leaves the document
  // (test/measurements/toast.test.ts).
  provider.setInteraction({ focus: false });
}

/**
 * An F6 in the direction of the F6 that moved the focus here goes on to the other end of the
 * component that gave that key to the page. Gives `true` when the focus is then outside the
 * viewport.
 */
function goOn(event: KeyboardEvent) {
  const viewport = element.value;
  const entered = origin.value?.event;
  if (!viewport || entered?.shiftKey !== event.shiftKey) return false;
  const loop = f6Loops.get(entered);
  if (!loop) return false;
  loop();
  return hasLeft(viewport);
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  const f6 = event.key === 'F6';
  // No window listener takes the focus back to the viewport.
  if (f6) event.stopPropagation();
  const back =
    f6 ||
    (event.key === 'Tab' && event.shiftKey && event.target === element.value) ||
    // An Escape that no toast took (VUE-130).
    (event.key === 'Escape' && !isComposing(event));
  if ((f6 && goOn(event)) || (back && returnFocus())) {
    event.stopPropagation();
    event.preventDefault();
  }
}

// A `mouseleave` while a toast leaves waits for the end of the leaves, so the stack stays
// expanded while the user closes toasts one after the other.
let heldLeave = false;

function enter() {
  heldLeave = false;
  provider.setInteraction({ hover: true });
}

function leave() {
  if (provider.leaving > 0) heldLeave = true;
  else provider.setInteraction({ hover: false });
}

watch(
  () => provider.leaving,
  (leaving) => {
    if (leaving > 0 || !heldLeave) return;
    heldLeave = false;
    provider.setInteraction({ hover: false });
  },
);

// One tab stop leads to the stack while a toast of high priority has no tab stop of its own.
const tabStop = computed(
  () => !provider.focused && provider.toasts.some((toast) => toast.priority === 'high'),
);
/** F6 moves the focus to the viewport, and the focus stays there. */
let focusByF6 = false;
let keyboardFocus: { target: Element; id: string } | null = null;

function canKeepFocus(target: Element) {
  return !target.matches(':disabled') && checkVisibility(target, { visibilityProperty: true });
}

function restoreFocus() {
  const viewport = element.value;
  if (!viewport || !keyboardFocus) return;
  const { target, id } = keyboardFocus;
  const root = provider.rootElement(id);
  if (contains(root, target) && canKeepFocus(target)) return;
  keyboardFocus = null;
  const doc = viewport.ownerDocument;
  const active = activeElement(doc);
  if (active !== doc.body && active !== target) return;
  if (!provider.toasts.some((toast) => toast.id === id)) return;
  (root && !root.inert ? root : viewport).focus({ preventScroll: true });
}

onBeforeUnmount(() => {
  const viewport = element.value;
  if (!viewport || !contains(viewport, activeElement(viewport.ownerDocument))) return;
  if (!provider.returnFocusFromToasts(viewport)) returnFocus();
});

/**
 * The toast that a focus of the viewport from outside goes on to: the first one for Tab, and the
 * last one for Shift+Tab. Gives `null` when the focus stays, such as for a call of `focus()` with no
 * element focused before it.
 */
function edgeFor(event: FocusEvent, viewport: HTMLElement) {
  // A focus from outside the page follows the `focus` of the window, with no related target and no
  // key in the page (test/measurements/toast.test.ts). Chromium sends the two to the page in two
  // messages (`SetFocus` and `SetInitialFocus`), so the second one can come some tasks later.
  const fromOutsidePage =
    viewport !== activeAtWindowBlur && event.timeStamp - windowFocusTime < 100;
  // The focus of a frame of the page comes back in the same way.
  const frame =
    fromOutsidePage && activeAtWindowBlur?.localName === 'iframe' ? activeAtWindowBlur : null;
  const from = (event.relatedTarget as Element | null) ?? frame;
  if (from) {
    if (contains(viewport, from)) return null;
    let start: Element = viewport;
    for (const shadow of shadowRootsOf(viewport)) {
      if (shadow === from.getRootNode()) break;
      start = shadow.host;
    }
    const fromAfter = start.compareDocumentPosition(from) & Node.DOCUMENT_POSITION_FOLLOWING;
    return fromAfter ? 'last' : 'first';
  }
  // The page gets the key when no element has the focus, such as after a press on plain text.
  if (tabKey) return tabKey.shiftKey ? 'last' : 'first';
  if (!fromOutsidePage) return null;
  // Tab enters the page at its first tab stop, and Shift+Tab at its last one.
  const stops = tabbables(viewport.ownerDocument.body);
  const isFirst = stops[0] === viewport;
  const isLast = stops.at(-1) === viewport;
  if (isFirst === isLast) return null;
  return isFirst ? 'first' : 'last';
}

function onFocusin(event: FocusEvent) {
  const target = event.target as Element;
  const viewport = element.value;
  const related = event.relatedTarget as Element | null;
  if (related ? !contains(viewport, related) : target !== activeAtWindowBlur) entry = related;
  // A press gives no `:focus-visible` focus, so it does not keep the stack expanded
  // (test/measurements/toast.test.ts).
  keyboardFocus = null;
  if (!provider.toasts.length || !target.matches(':focus-visible')) return;
  const toast = provider.toasts.find(({ id }) => contains(provider.rootElement(id), target));
  if (toast) keyboardFocus = { target, id: toast.id };
  const edge = target === viewport && tabStop.value && !focusByF6 ? edgeFor(event, viewport) : null;
  // A later focus, such as the one that a move of the portal restores, comes from the page.
  windowFocusTime = -Infinity;
  provider.setInteraction({ focus: true });
  // The toast then matches `:focus-visible` (test/measurements/toast.test.ts).
  if (edge) focusToast(edge);
}

function onFocusout(event: FocusEvent) {
  // When the window loses the focus, its `blur` comes after this event
  // (test/measurements/toast.test.ts).
  activeAtWindowBlur = null;
  const related = event.relatedTarget as Element | null;
  if (related && contains(element.value, related)) return;
  provider.setInteraction({ focus: false });
  const previous = keyboardFocus;
  if (related) keyboardFocus = null;
  else if (previous) {
    // A blur can precede removal of the node or a change to its focusability.
    queueMicrotask(() => {
      if (keyboardFocus === previous && canKeepFocus(previous.target)) keyboardFocus = null;
    });
  }
}

// The window and the page stop the timers from the mount, so a toast that comes while the window
// has no focus waits.
watch(
  element,
  (viewport, _, onCleanup) => {
    if (!viewport) return;
    onCleanup(
      provider.setViewport({
        element: viewport,
        restoreFocus,
        portal,
        returnFocus() {
          const target = origin.value?.element ?? entry;
          if (target === viewport.ownerDocument.body || !returnFocus(target)) dropFocus(viewport);
        },
      }),
    );
    const doc = viewport.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    let check: ReturnType<typeof setTimeout> | undefined;
    // The window gets `blur` when the focus goes into a frame of the page. The page has the focus
    // then, and the frame is the active element one task later (test/measurements/toast.test.ts).
    const onBlur = () => {
      activeAtWindowBlur = activeElement(doc);
      provider.setInteraction({ windowFocused: false });
      clearTimeout(check);
      check = setTimeout(() => {
        const active = activeElement(doc);
        if (active?.localName !== 'iframe' || !doc.hasFocus()) return;
        activeAtWindowBlur = active;
        provider.setInteraction({ windowFocused: true });
      });
    };
    const onFocus = (event: FocusEvent) => {
      windowFocusTime = event.timeStamp;
      clearTimeout(check);
      provider.setInteraction({ windowFocused: true });
    };
    const onVisibilitychange = () =>
      provider.setInteraction({ hidden: doc.visibilityState === 'hidden' });
    onVisibilitychange();
    win.addEventListener('blur', onBlur);
    win.addEventListener('focus', onFocus);
    doc.addEventListener('visibilitychange', onVisibilitychange);
    onCleanup(() => {
      clearTimeout(check);
      win.removeEventListener('blur', onBlur);
      win.removeEventListener('focus', onFocus);
      doc.removeEventListener('visibilitychange', onVisibilitychange);
      // The states that the element gave end with it, so that the timers of another viewport run.
      // Firefox and WebKit send no `focusout` when the focused element leaves the document
      // (test/measurements/toast.test.ts).
      provider.setInteraction({ hover: false, focus: false, windowFocused: true, hidden: false });
    });
  },
  { immediate: true, flush: 'post' },
);

// A script can focus the empty viewport. The next toast sends no `focusin`.
watch(
  () => provider.toasts.length > 0,
  (any) => {
    if (any && element.value?.matches(':focus-visible')) provider.setInteraction({ focus: true });
  },
  { flush: 'sync' },
);

watch(
  [element, () => provider.toasts.length > 0],
  ([viewport, any], _, onCleanup) => {
    if (!viewport || !any) return;
    const doc = viewport.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    const onWindowKeydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Tab') {
        tabKey = event;
        setTimeout(() => (tabKey = null));
      }
      if (event.key !== 'F6') return;
      // A focus listener of the developer can close the toasts.
      const active = activeElement(doc);
      origin.value = active && { element: active, event };
      // The viewport then matches `:focus-visible` (test/measurements/toast.test.ts).
      focusByF6 = true;
      viewport.focus({ preventScroll: true });
      focusByF6 = false;
      event.preventDefault();
    };
    // A touch device sends `mouseleave` only at the next tap on another element
    // (test/measurements/toast.test.ts).
    const onPointerdown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' && !event.composedPath().includes(viewport)) {
        provider.setInteraction({ hover: false, focus: false });
      }
    };
    win.addEventListener('keydown', onWindowKeydown);
    doc.addEventListener('pointerdown', onPointerdown, true);
    onCleanup(() => {
      win.removeEventListener('keydown', onWindowKeydown);
      doc.removeEventListener('pointerdown', onPointerdown, true);
    });
  },
  { immediate: true, flush: 'post' },
);

// Older versions of WebKit send no `mouseleave` when the toast under the pointer leaves the document,
// only a `mouseover` outside (test/measurements/toast.test.ts).
watch(
  [element, () => provider.expanded],
  ([viewport, expanded], _, onCleanup) => {
    if (!viewport || !expanded) return;
    const onMouseover = (event: MouseEvent) => {
      if (!event.composedPath().includes(viewport)) leave();
    };
    viewport.ownerDocument.addEventListener('mouseover', onMouseover, true);
    onCleanup(() => viewport.ownerDocument.removeEventListener('mouseover', onMouseover, true));
  },
  { flush: 'post' },
);

const sentinels = computed(() => mounted.value && !!origin.value && provider.toasts.length > 0);

/**
 * Moves the focus to the first or the last toast that is not inert. Gives `false` when no toast can
 * take it.
 */
function focusToast(edge: 'first' | 'last') {
  const roots = provider.toasts
    .map((toast) => provider.rootElement(toast.id))
    .filter((root) => root && !root.inert);
  const root = edge === 'first' ? roots[0] : roots.at(-1);
  root?.focus();
  return !!root;
}

/**
 * A sentinel that gets the focus from a toast returns it to the origin. From another place, it
 * sends the focus to the first or the last toast that is not inert.
 */
function onSentinelFocus(edge: 'first' | 'last', event: FocusEvent) {
  const viewport = element.value;
  const related = event.relatedTarget as Element | null;
  const fromToast = !!related && related !== viewport && contains(viewport, related);
  if (fromToast || !focusToast(edge)) returnFocus();
}

const state = computed<ToastViewportState>(() => ({ expanded: provider.expanded }));

function elementProps() {
  const height = provider.toasts[0]?.height;
  return mergeProps(
    {
      role: 'region',
      tabindex: tabStop.value ? 0 : -1,
      'data-expanded': state.value.expanded ? '' : undefined,
      style: { '--toast-frontmost-height': height ? `${height}px` : undefined },
      onMouseenter: enter,
      onMousemove: enter,
      onPointerdown: enter,
      onMouseleave: leave,
      onFocusin,
      onFocusout,
      onKeydown,
    },
    attrs,
  );
}

defineExpose({ element });
</script>

<template>
  <template v-if="$slots.element">
    <span
      v-if="sentinels"
      tabindex="0"
      aria-hidden="true"
      :style="visuallyHidden"
      @focus="onSentinelFocus('first', $event)"
    />
    <slot name="element" :props="elementProps()" :elementRef="setElement" :state="state" />
    <span
      v-if="sentinels"
      tabindex="0"
      aria-hidden="true"
      :style="visuallyHidden"
      @focus="onSentinelFocus('last', $event)"
    />
  </template>
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <span
      v-if="sentinels"
      tabindex="0"
      aria-hidden="true"
      :style="visuallyHidden"
      @focus="onSentinelFocus('first', $event)"
    />
    <slot :state="state" />
    <span
      v-if="sentinels"
      tabindex="0"
      aria-hidden="true"
      :style="visuallyHidden"
      @focus="onSentinelFocus('last', $event)"
    />
  </component>
  <div v-else v-bind="elementProps()" :ref="setElement">
    <span
      v-if="sentinels"
      tabindex="0"
      aria-hidden="true"
      :style="visuallyHidden"
      @focus="onSentinelFocus('first', $event)"
    />
    <slot :state="state" />
    <span
      v-if="sentinels"
      tabindex="0"
      aria-hidden="true"
      :style="visuallyHidden"
      @focus="onSentinelFocus('last', $event)"
    />
  </div>
</template>
