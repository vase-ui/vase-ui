<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarMonthGridRowProps, CalendarMonthGridRowState } from './types';

defineProps<CalendarMonthGridRowProps>();
defineSlots<{
  default?(scope: { state: CalendarMonthGridRowState }): unknown;
  element?(scope: ElementSlotProps<CalendarMonthGridRowState>): unknown;
}>();

const calendar = injectCalendar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { role: 'row', ...stateAttributes(calendar.state) };
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="calendar.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="calendar.state" />
  </component>
  <div
    v-else
    :role="own('row')"
    :data-disabled="calendar.state.disabled ? '' : undefined"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="calendar.state" />
  </div>
</template>
