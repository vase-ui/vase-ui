<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { isRtl, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { ownerWindow } from '../common/owner';
import { injectNumberFieldRoot, noSelectStyle } from './root';
import type { NumberFieldScrubAreaProps, NumberFieldScrubAreaState } from './types';

interface Scrub {
  readonly window: Window;
  readonly pointerId: number;
  readonly start: number | null;
  /** The end of the line is to the left. */
  readonly rtl: boolean;
  x: number;
  y: number;
  /** The distance on the axis that no step used yet. */
  distance: number;
}

const props = withDefaults(defineProps<NumberFieldScrubAreaProps>(), {
  orientation: 'horizontal',
  pixelSensitivity: 2,
});
defineSlots<{
  default?(scope: { state: NumberFieldScrubAreaState }): unknown;
  element?(scope: ElementSlotProps<NumberFieldScrubAreaState>): unknown;
}>();

const root = injectNumberFieldRoot('ScrubArea');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
let scrub: Scrub | undefined;

// A scrub ends with no commit when the field becomes disabled or read-only.
watch(
  () => root.state.disabled || root.state.readonly,
  (off) => off && end(),
);
onBeforeUnmount(() => end());

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'presentation',
    style: noSelectStyle,
    ...root.attributes,
    onPointerdown,
    onTouchstart,
  };
}

defineExpose({ element });

function onPointerdown(event: PointerEvent) {
  const { state } = root;
  if (event.button !== 0 || state.disabled || state.readonly) return;
  if (event.pointerType === 'mouse') {
    // The focus stays in the text input, and a label in the area still gets its click (measured).
    event.preventDefault();
    root.focusInput();
  }
  end();
  const area = event.currentTarget as Element;
  const win = ownerWindow(area);
  scrub = {
    window: win,
    pointerId: event.pointerId,
    start: state.value,
    rtl: isRtl(area),
    x: event.clientX,
    y: event.clientY,
    distance: 0,
  };
  root.setScrubbing(true);
  win.addEventListener('pointermove', onMove);
  // An ancestor can stop `pointerup` before it gets to the area (measured).
  win.addEventListener('pointerup', onRelease, true);
  win.addEventListener('pointercancel', onCancel, true);
}

// `touch-action` does not apply to an inline element, so the area cancels the touch to keep the
// page still. Two fingers still zoom (measured).
function onTouchstart(event: TouchEvent) {
  const { state } = root;
  if (event.touches.length === 1 && !state.disabled && !state.readonly) event.preventDefault();
}

function onMove(event: PointerEvent) {
  const current = scrub;
  if (!current || event.pointerId !== current.pointerId) return;
  // A move toward the end of the line, or up, steps up.
  const moveX = event.clientX - current.x;
  current.distance +=
    props.orientation === 'horizontal' ? (current.rtl ? -moveX : moveX) : current.y - event.clientY;
  current.x = event.clientX;
  current.y = event.clientY;
  const size = props.pixelSensitivity > 0 ? props.pixelSensitivity : 1;
  const steps = Math.trunc(current.distance / size);
  if (steps === 0) return;
  current.distance -= steps * size;
  root.step(steps > 0 ? 1 : -1, event, 'scrub', event, Math.abs(steps));
}

function onRelease(event: PointerEvent) {
  if (event.pointerId === scrub?.pointerId) end(event);
}

function onCancel(event: PointerEvent) {
  if (event.pointerId === scrub?.pointerId) end();
}

/** Ends the scrub, with a commit when `release` is the event of a release. */
function end(release?: PointerEvent) {
  const current = scrub;
  if (!current) return;
  scrub = undefined;
  current.window.removeEventListener('pointermove', onMove);
  current.window.removeEventListener('pointerup', onRelease, true);
  current.window.removeEventListener('pointercancel', onCancel, true);
  root.setScrubbing(false);
  const { value } = root.state;
  if (release && value !== current.start) root.commit(value, 'scrub', release);
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="root.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="root.state" />
  </component>
  <span
    v-else
    :role="own('presentation')"
    :style="noSelectStyle"
    :data-disabled="root.attributes['data-disabled']"
    :data-valid="root.attributes['data-valid']"
    :data-invalid="root.attributes['data-invalid']"
    :data-touched="root.attributes['data-touched']"
    :data-dirty="root.attributes['data-dirty']"
    :data-filled="root.attributes['data-filled']"
    :data-readonly="root.attributes['data-readonly']"
    :data-required="root.attributes['data-required']"
    :data-scrubbing="root.attributes['data-scrubbing']"
    :onPointerdown="onPointerdown"
    :onTouchstart="onTouchstart"
    :ref="setElement"
  >
    <slot :state="root.state" />
  </span>
</template>
