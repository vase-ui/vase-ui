<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useAttributesAfterMount } from '../common/writeAttributes';
import { clockAttributes, injectClock } from './clock';
import type { TimeClockHandProps, TimeClockHandState } from './types';
import { angleOfFaceNumber, radiusOfFaceNumber } from './views';

const props = defineProps<TimeClockHandProps>();
defineSlots<{
  default?(scope: { state: TimeClockHandState }): unknown;
  element?(scope: ElementSlotProps<TimeClockHandState>): unknown;
}>();

const attrs = useAttrs();
const clock = injectClock();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
// A minute or a second has a number for each 5.
const state = computed<TimeClockHandState>(() => ({
  ...clock.state,
  inner: clock.selectedNumber.inner,
  betweenNumbers: clock.view !== 'hour' && clock.selectedNumber.value % 5 !== 0,
}));

const style = () => ({
  '--time-clock-hand-angle': `${angleOfFaceNumber(clock.view, clock.selectedNumber)}deg`,
  '--time-clock-hand-length': radiusOfFaceNumber(clock.selectedNumber),
});

useAttributesAfterMount(
  element,
  () => mergeProps(ownProps(), attrs),
  () => props.as,
);

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    'aria-hidden': 'true',
    ...clockAttributes(state.value),
    'data-inner': state.value.inner ? '' : undefined,
    'data-between-numbers': state.value.betweenNumbers ? '' : undefined,
    // A server with another hour cycle puts the hand on another ring.
    'data-allow-mismatch': 'style',
    style: style(),
  };
}
</script>

<!-- A clock with no value has no hand. -->
<template>
  <MergedProps
    v-if="!state.empty && $slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="!state.empty && as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else-if="!state.empty"
    :aria-hidden="own('true')"
    :data-view="state.view"
    :data-disabled="state.disabled ? '' : undefined"
    :data-readonly="state.readonly ? '' : undefined"
    :data-dragging="state.dragging ? '' : undefined"
    :data-inner="state.inner ? '' : undefined"
    :data-between-numbers="state.betweenNumbers ? '' : undefined"
    :data-allow-mismatch="own('style')"
    :style="style()"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
