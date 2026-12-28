<script setup lang="ts">
import { computed, onScopeDispose, useId, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { injectDrawer } from './root';
import {
  along,
  axisOf,
  isOnAxis,
  oppositeOf,
  opensAtRelease,
  toward,
  useSwipeTracker,
} from './swipe';
import type { DrawerSwipeAreaProps, DrawerSwipeAreaState } from './types';

const props = withDefaults(defineProps<DrawerSwipeAreaProps>(), {
  disabled: false,
  swipeDirection: undefined,
});
defineSlots<{
  default?(scope: { state: DrawerSwipeAreaState }): unknown;
  element?(scope: ElementSlotProps<DrawerSwipeAreaState>): unknown;
}>();

const drawer = injectDrawer('SwipeArea');
const { root } = drawer.dialog;
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const elementId = computed(() => givenId(props.id) ?? generatedId);

const direction = computed(() => props.swipeDirection ?? oppositeOf(drawer.swipeDirection));
const closing = computed(() => oppositeOf(direction.value));

// The area is a trigger of its root: its id names it, and a press on it is no outside press.
const removeTrigger = root.addTrigger({
  get id() {
    return elementId.value;
  },
  get element() {
    return element.value;
  },
  payload: undefined,
  get disabled() {
    return props.disabled;
  },
});
onScopeDispose(removeTrigger);

let movement = 0;
let opened = false;
/** The distance from the open place to the closed place of the popup. */
let closed: number | null = null;

function popupSize(popup: HTMLElement) {
  return axisOf(closing.value) === 'x' ? popup.offsetWidth : popup.offsetHeight;
}

// The popup shows in the class of its enter, at its closed place (test/measurements/drawer.test.ts).
function closedPlace(popup: HTMLElement) {
  const size = popupSize(popup);
  const matrix = new DOMMatrixReadOnly(getComputedStyle(popup).transform);
  const offset = Math.abs(axisOf(closing.value) === 'x' ? matrix.m41 : matrix.m42);
  return offset > 0.5 ? Math.min(size, offset) : size;
}

function follow() {
  const popup = root.popup;
  if (!opened || !root.open || !popup || !drawer.popupVisible) return;
  closed ??= closedPlace(popup);
  if (!closed) return;
  const shown = Math.max(0, movement);
  const damped = shown > closed ? closed + Math.sqrt(shown - closed) : shown;
  const moved = toward(closing.value, closed - damped);
  drawer.write({ ...moved, progress: 1 - Math.min(shown / closed, 1) });
}

function finish() {
  opened = false;
  closed = null;
  movement = 0;
  drawer.write({ x: 0, y: 0, progress: 0 });
  drawer.setSwiping(false);
}

const enabled = computed(() => !props.disabled && (!root.open || tracker.swiping.value));

// The `touch-action` of the area keeps its axis from each scroller around it, so no `claim` reads one
// (test/measurements/drawer.test.ts).
const tracker = useSwipeTracker({
  axis: () => axisOf(direction.value),
  fromPress: true,
  press(event) {
    if (props.disabled || root.open) return false;
    // The focus stays where it was. WebKit still selects text, so the area has `user-select: none`
    // (test/measurements/drawer.test.ts).
    if (event.pointerType !== 'touch' && event.cancelable) event.preventDefault();
    return true;
  },
  move(x, y, event) {
    movement = along(direction.value, x, y);
    if (!opened && movement >= 1 && isOnAxis(axisOf(direction.value), x, y)) {
      opened = !root.request(true, 'swipe', event, element.value).isCanceled;
      if (opened && root.open) {
        drawer.setSwiping(true);
        if (!drawer.popupVisible) drawer.write({ x: 0, y: 0, progress: 1 });
      }
    }
    follow();
  },
  end(release) {
    if (release && opened && root.open) {
      const popup = root.popup;
      const keep = opensAtRelease(
        popup ? popupSize(popup) : null,
        movement,
        along(direction.value, release.lastVelocityX, release.lastVelocityY),
      );
      if (!keep) {
        // The popup leaves from the place of the drag.
        if (popup?.style.transition === 'none') popup.style.transition = '';
        popup?.removeAttribute('data-swiping');
        root.request(false, 'swipe', release.event, element.value);
      }
    }
    finish();
  },
});

watch([() => props.disabled, () => root.open] as const, ([disabled, open], [, wasOpen]) => {
  if (disabled && tracker.pressing) {
    tracker.cancel();
    return;
  }
  if (open && !wasOpen && opened && tracker.swiping.value && !drawer.swiping) {
    drawer.setSwiping(true);
    if (drawer.popupVisible) follow();
    else drawer.write({ x: 0, y: 0, progress: 1 });
  } else if (!open && wasOpen && opened && tracker.pressing) {
    tracker.cancel();
  }
});

watch(
  () => drawer.popupVisible,
  (visible) => {
    if (visible && tracker.swiping.value) follow();
  },
  { flush: 'sync' },
);

const state = computed<DrawerSwipeAreaState>(() => ({
  open: root.open,
  swiping: tracker.swiping.value,
  swipeDirection: direction.value,
  disabled: props.disabled,
}));

const { listeners } = tracker;
// Vapor writes a literal in a template only once. A value of an object comes back when the developer
// removes theirs.
const hidden = { role: 'presentation', 'aria-hidden': 'true' } as const;
function style() {
  return {
    'touch-action': axisOf(direction.value) === 'x' ? 'pan-y' : 'pan-x',
    'user-select': 'none',
    '-webkit-user-select': 'none',
    'pointer-events': enabled.value ? undefined : 'none',
  } as const;
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  const { value } = state;
  return {
    id: elementId.value,
    ...hidden,
    'data-open': value.open ? '' : undefined,
    'data-swiping': value.swiping ? '' : undefined,
    'data-swipe-direction': value.swipeDirection,
    'data-disabled': value.disabled ? '' : undefined,
    style: style(),
    ...listeners,
  };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :id="elementId"
    :role="own(hidden.role)"
    :aria-hidden="hidden['aria-hidden']"
    :data-open="state.open ? '' : undefined"
    :data-swiping="state.swiping ? '' : undefined"
    :data-swipe-direction="state.swipeDirection"
    :data-disabled="state.disabled ? '' : undefined"
    :style="style()"
    :onPointerdown="listeners.onPointerdown"
    :onPointermove="listeners.onPointermove"
    :onPointerup="listeners.onPointerup"
    :onPointercancel="listeners.onPointercancel"
    :onLostpointercapture="listeners.onLostpointercapture"
    :onContextmenu="listeners.onContextmenu"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
