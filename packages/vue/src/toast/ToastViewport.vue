<script setup lang="ts">
import { computed, inject, onBeforeUnmount, shallowRef, watch } from 'vue';
import { checkVisibility } from '../common/checkVisibility';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { f6Loops } from '../common/f6';
import { useIsHydrated } from '../common/hydration';
import { activeElement, contains } from '../common/shadowDom';
import { tabbables } from '../common/tabbable';
import { sentinel } from '../common/visuallyHidden';
import { focusAs } from '../popup/focus';
import { isComposing } from '../popup/layer';
import { injectToastProvider, toastPortalKey, useToastRegion } from './provider';
import type { ToastViewportProps, ToastViewportState } from './types';

defineProps<ToastViewportProps>();
defineSlots<{
  default?(scope: { state: ToastViewportState }): unknown;
  element?(scope: ElementSlotProps<ToastViewportState>): unknown;
}>();

const provider = injectToastProvider('<Toast.Viewport>');
const portal = inject(toastPortalKey, () => null);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
useToastRegion(element);
const mounted = useIsHydrated();
/** The element that had the focus before F6, and the event of that F6. */
const origin = shallowRef<{ element: Element; event: KeyboardEvent } | null>(null);
/**
 * The active element when the window lost the focus. When the window gets the focus back, Chromium
 * and Firefox send it `focusin` with no related target (test/measurements/tooltip.test.ts). That
 * focus does not come into the viewport from outside.
 */
let activeAtWindowBlur: Element | null = null;

/** Gives `true` when the focus is outside the viewport. The viewport then has no origin. */
function hasLeft(viewport: HTMLElement) {
  const outside = !contains(viewport, activeElement(viewport.ownerDocument));
  if (outside) origin.value = null;
  return outside;
}

/**
 * Moves the focus to the target, which is the origin for a key. Gives `true` when the focus is then
 * outside the viewport. The focus has the ring, as after a key, except with `byKey` `false`.
 */
function returnFocus(target: Element | null = origin.value?.element ?? null, byKey = true) {
  const viewport = element.value;
  if (!target || !viewport) return false;
  const doc = viewport.ownerDocument;
  if (target === doc.body) (activeElement(doc) as HTMLElement | null)?.blur();
  else focusAs(target as HTMLElement, byKey ? 'keyboard' : '');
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
  // The lost focus had the ring.
  focusAs(root && !root.inert ? root : viewport, 'keyboard');
}

onBeforeUnmount(() => {
  const viewport = element.value;
  if (!viewport || !contains(viewport, activeElement(viewport.ownerDocument))) return;
  if (!provider.returnFocusFromToasts(viewport)) returnFocus(undefined, false);
});

function onFocusin(event: FocusEvent) {
  const target = event.target as Element;
  if (!event.relatedTarget && target !== activeAtWindowBlur) provider.forgetEntry();
  // A press gives no `:focus-visible` focus, so it does not keep the stack expanded
  // (test/measurements/toast.test.ts).
  keyboardFocus = null;
  if (!provider.toasts.length || !target.matches(':focus-visible')) return;
  const toast = provider.toasts.find(({ id }) => contains(provider.rootElement(id), target));
  if (toast) keyboardFocus = { target, id: toast.id };
  provider.setInteraction({ focus: true });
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
        returnFocus(toEntry, byKey) {
          const target = origin.value?.element;
          const moved = (!!target && returnFocus(target, byKey)) || toEntry();
          if (target === viewport.ownerDocument.body || !moved) dropFocus(viewport);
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
    const onFocus = () => {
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
      if (event.defaultPrevented || event.key !== 'F6') return;
      // A focus listener of the developer can close the toasts.
      const active = activeElement(doc);
      origin.value = active && { element: active, event };
      // The toasts expand when the viewport matches `:focus-visible` (`focusFirst` of
      // `common/keys.ts`).
      viewport.focus({ preventScroll: true, focusVisible: true });
      event.preventDefault();
    };
    // A touch device sends `mouseleave` only at the next tap on another element
    // (test/measurements/toast.test.ts).
    const onPointerdown = (event: PointerEvent) => {
      const inside = event.composedPath().includes(viewport);
      // A press on the trigger of a popup can give the focus to the popup, and none to the viewport.
      if (inside && activeElement(doc) === doc.body) provider.forgetEntry();
      if (event.pointerType === 'touch' && !inside) {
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
 * Moves the focus to the first or the last tab stop of the toasts that are not inert. Gives `false`
 * when no toast can take it.
 */
function focusToasts(edge: 'first' | 'last') {
  const stops = provider.toasts.flatMap((toast) => {
    const root = provider.rootElement(toast.id);
    return root && !root.inert ? [root, ...tabbables(root)] : [];
  });
  const stop = edge === 'first' ? stops[0] : stops.at(-1);
  // Tab or Shift+Tab gave the focus to the sentinel, which no pointer reaches.
  stop?.focus({ focusVisible: true });
  return !!stop;
}

/**
 * A sentinel that gets the focus from a toast returns it to the origin. From another place, it
 * sends the focus to the first or the last tab stop of the toasts.
 */
function onSentinelFocus(edge: 'first' | 'last', event: FocusEvent) {
  const viewport = element.value;
  const related = event.relatedTarget as Element | null;
  const fromToast = !!related && related !== viewport && contains(viewport, related);
  if (fromToast || !focusToasts(edge)) returnFocus();
}

const state = computed<ToastViewportState>(() => ({ expanded: provider.expanded }));

// Vapor writes a literal in a template only once. A value of an object comes back when the developer
// removes theirs.
const region = { role: 'region', tabindex: -1 } as const;
function style() {
  const height = provider.toasts[0]?.height;
  return { '--toast-frontmost-height': height ? `${height}px` : undefined };
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    ...region,
    'data-expanded': state.value.expanded ? '' : undefined,
    style: style(),
    onMouseenter: enter,
    onMousemove: enter,
    onPointerdown: enter,
    onMouseleave: leave,
    onFocusin,
    onFocusout,
    onKeydown,
  };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <span v-if="sentinels" v-bind="sentinel" @focus="onSentinelFocus('first', $event)" />
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
    <span v-if="sentinels" v-bind="sentinel" @focus="onSentinelFocus('last', $event)" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <span v-if="sentinels" v-bind="sentinel" @focus="onSentinelFocus('first', $event)" />
    <slot :state="state" />
    <span v-if="sentinels" v-bind="sentinel" @focus="onSentinelFocus('last', $event)" />
  </component>
  <div
    v-else
    :role="own(region.role)"
    :tabindex="region.tabindex"
    :data-expanded="state.expanded ? '' : undefined"
    :style="style()"
    :onMouseenter="enter"
    :onMousemove="enter"
    :onPointerdown="enter"
    :onMouseleave="leave"
    :onFocusin="onFocusin"
    :onFocusout="onFocusout"
    :onKeydown="onKeydown"
    :ref="setElement"
  >
    <span v-if="sentinels" v-bind="sentinel" @focus="onSentinelFocus('first', $event)" />
    <slot :state="state" />
    <span v-if="sentinels" v-bind="sentinel" @focus="onSentinelFocus('last', $event)" />
  </div>
</template>
