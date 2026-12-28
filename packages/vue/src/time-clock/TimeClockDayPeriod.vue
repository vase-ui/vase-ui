<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useButton } from '../common/button';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { dayPeriodText } from '../common/date-time/format';
import { clockAttributes, injectClock } from './clock';
import type { TimeClockDayPeriodProps, TimeClockDayPeriodState } from './types';

const props = defineProps<TimeClockDayPeriodProps>();
defineSlots<{
  default?(scope: { state: TimeClockDayPeriodState }): unknown;
  element?(scope: ElementSlotProps<TimeClockDayPeriodState>): unknown;
}>();

const clock = injectClock();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const button = useButton({
  element,
  disabled: () => clock.state.disabled || clock.isDayPeriodDisabled(props.value),
  tag: useAsTag(() => props.as, 'button'),
  type: 'button',
});
const state = computed<TimeClockDayPeriodState>(() => ({
  ...clock.state,
  disabled: button.disabled.value,
  selected: !clock.state.empty && clock.dayPeriod === props.value,
}));
const text = computed(() => dayPeriodText(props.value, clock.locale));

function onClick(event: MouseEvent) {
  if (button.stopWhileDisabled(event)) return;
  clock.selectDayPeriod(props.value, createChangeEventDetails('item-press', event));
}

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({
    'aria-pressed': state.value.selected ? 'true' : 'false',
    ...clockAttributes(clock.state),
    // CSS has `:disabled`.
    'data-disabled': undefined,
    onClick,
  });
}
</script>

<!-- A 24-hour face has no day period. Vue allows a text mismatch only for an element whose one
child is the text, so the text has a branch with no slot. -->
<template>
  <MergedProps
    v-if="clock.hourCycle === 12 && $slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component
    :is="as"
    v-else-if="clock.hourCycle === 12 && as"
    v-bind="own(ownProps())"
    :ref="setElement"
  >
    <slot :state="state">{{ text }}</slot>
  </component>
  <button
    v-else-if="clock.hourCycle === 12 && $slots.default"
    v-bind="own(ownProps())"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
  <button
    v-else-if="clock.hourCycle === 12"
    :type="own('button')"
    :disabled="state.disabled"
    :aria-pressed="state.selected ? 'true' : 'false'"
    :data-view="state.view"
    :data-readonly="state.readonly ? '' : undefined"
    :data-dragging="state.dragging ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    {{ text }}
  </button>
</template>
