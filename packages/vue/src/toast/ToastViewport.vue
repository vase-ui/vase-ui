<script setup lang="ts">
import { computed, mergeProps, shallowRef, useAttrs, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useIsHydrated } from '../common/hydration';
import { visuallyHidden } from '../common/visuallyHidden';
import { isComposing } from '../popup/layer';
import { injectToastProvider } from './provider';
import type { ToastViewportProps, ToastViewportState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<ToastViewportProps>();
defineSlots<{
  default?(scope: { state: ToastViewportState }): unknown;
  element?(scope: ElementSlotProps<ToastViewportState>): unknown;
}>();

const provider = injectToastProvider('<Toast.Viewport>');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const mounted = useIsHydrated();
/** The element that had the focus before F6. */
const origin = shallowRef<Element | null>(null);
/**
 * The element that had the focus when the focus came into the viewport from outside. A close of the
 * last toast returns the focus to it when F6 gave no origin.
 */
let entry: Element | null = null;
/**
 * The active element when the window lost the focus. When the window gets the focus back, Chromium
 * and Firefox send it `focusin` with no related target (test/measurements/tooltip.test.ts). That
 * focus does not come into the viewport from outside.
 */
let activeAtWindowBlur: Element | null = null;

/**
 * Moves the focus to the target, which is the origin for a key. Gives `true` when the focus is then
 * outside the viewport.
 */
function returnFocus(target = origin.value) {
  const viewport = element.value;
  if (!target || !viewport) return false;
  const doc = viewport.ownerDocument;
  if (target === doc.body) (doc.activeElement as HTMLElement | null)?.blur();
  else (target as HTMLElement).focus({ preventScroll: true });
  const outside = !viewport.contains(doc.activeElement);
  if (outside) origin.value = null;
  return outside;
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  const f6 = event.key === 'F6';
  // No window listener takes the focus back to the viewport.
  if (f6) event.stopPropagation();
  const back =
    f6 ||
    (event.key === 'Tab' &&
      event.shiftKey &&
      (event.target === element.value || event.target === focusLabel)) ||
    // An Escape that no toast took (VUE-130).
    (event.key === 'Escape' && !isComposing(event));
  if (back && returnFocus()) {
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
// NVDA reads the entire region on focus. Give F6 a target with just the name of the region.
let focusLabel: HTMLSpanElement | undefined;
let focusByF6 = false;

function removeFocusLabel() {
  const label = focusLabel;
  focusLabel = undefined;
  label?.remove();
}

function onFocusin(event: FocusEvent) {
  const target = event.target as Element;
  const viewport = element.value;
  const related = event.relatedTarget as Element | null;
  if (related ? !viewport?.contains(related) : target !== activeAtWindowBlur) entry = related;
  // A press gives no `:focus-visible` focus, so it does not keep the stack expanded
  // (test/measurements/toast.test.ts).
  if (!target.matches(':focus-visible')) return;
  // A focus that comes from no element, such as the focus that the window gets back, stays.
  const passOn =
    target === viewport && tabStop.value && !focusByF6 && !!related && !viewport.contains(related);
  provider.setInteraction({ focus: true });
  if (!passOn) return;
  // Tab from before the viewport moves the focus to the first toast, and Shift+Tab from after it to
  // the last toast. The toast then matches `:focus-visible` (test/measurements/toast.test.ts).
  const fromAfter = viewport.compareDocumentPosition(related) & Node.DOCUMENT_POSITION_FOLLOWING;
  focusToast(fromAfter ? 'last' : 'first');
}

function onFocusout(event: FocusEvent) {
  const related = event.relatedTarget as Node | null;
  if (!related || !element.value?.contains(related)) provider.setInteraction({ focus: false });
  if (event.target === focusLabel && (related || element.value?.ownerDocument.hasFocus())) {
    removeFocusLabel();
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
        returnFocus: () => returnFocus(origin.value ?? entry),
      }),
    );
    const doc = viewport.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    let check: ReturnType<typeof setTimeout> | undefined;
    // The window gets `blur` when the focus goes into a frame of the page. The page has the focus
    // then, and the frame is the active element one task later (test/measurements/toast.test.ts).
    const onBlur = () => {
      activeAtWindowBlur = doc.activeElement;
      provider.setInteraction({ windowFocused: false });
      clearTimeout(check);
      check = setTimeout(() => {
        if (doc.activeElement?.localName === 'iframe' && doc.hasFocus()) {
          provider.setInteraction({ windowFocused: true });
        }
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

watch(
  [element, () => provider.toasts.length > 0],
  ([viewport, any], _, onCleanup) => {
    if (!viewport || !any) return;
    const doc = viewport.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    const onWindowKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'F6' || event.defaultPrevented) return;
      // A focus listener of the developer can close the toasts.
      origin.value = doc.activeElement;
      // The viewport then matches `:focus-visible` (test/measurements/toast.test.ts).
      focusByF6 = true;
      viewport.focus({ preventScroll: true });
      focusByF6 = false;
      if (doc.activeElement === viewport) {
        removeFocusLabel();
        const label = doc.createElement('span');
        label.tabIndex = -1;
        label.setAttribute('role', 'group');
        label.setAttribute('aria-live', 'off');
        for (const name of ['aria-label', 'aria-labelledby']) {
          const value = viewport.getAttribute(name);
          if (value) label.setAttribute(name, value);
        }
        Object.assign(label.style, visuallyHidden);
        focusLabel = label;
        viewport.insertBefore(label, viewport.firstElementChild);
        label.focus({ preventScroll: true });
      }
      event.preventDefault();
    };
    // A touch device sends `mouseleave` only at the next tap on another element
    // (test/measurements/toast.test.ts).
    const onPointerdown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' && !viewport.contains(event.target as Node)) {
        provider.setInteraction({ hover: false, focus: false });
      }
    };
    win.addEventListener('keydown', onWindowKeydown);
    doc.addEventListener('pointerdown', onPointerdown, true);
    onCleanup(() => {
      removeFocusLabel();
      win.removeEventListener('keydown', onWindowKeydown);
      doc.removeEventListener('pointerdown', onPointerdown, true);
    });
  },
  { immediate: true, flush: 'post' },
);

// WebKit sends no `mouseleave` when the toast under the pointer leaves the document
// (test/measurements/toast.test.ts).
watch(
  [element, () => provider.expanded],
  ([viewport, expanded], _, onCleanup) => {
    if (!viewport || !expanded) return;
    const onMouseover = (event: MouseEvent) => {
      if (!viewport.contains(event.target as Node)) leave();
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
  const fromToast = !!related && related !== viewport && !!viewport?.contains(related);
  if (fromToast || !focusToast(edge)) returnFocus();
}

const state = computed<ToastViewportState>(() => ({ expanded: provider.expanded }));

function elementProps() {
  const height = provider.toasts[0]?.height;
  return mergeProps(
    {
      role: 'region',
      tabindex: tabStop.value ? 0 : -1,
      'aria-live': 'polite',
      'aria-atomic': 'false',
      'aria-relevant': 'additions text',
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
