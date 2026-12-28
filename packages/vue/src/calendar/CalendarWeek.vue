<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarWeekProps, CalendarWeekState } from './types';

defineProps<CalendarWeekProps>();
defineSlots<{
  /** The content before the days, such as `Calendar.WeekNumber`. */
  default?(): unknown;
  /** One day of the week. */
  day?(scope: { day: Temporal.PlainDate; index: number }): unknown;
  element?(
    scope: ElementSlotProps<CalendarWeekState> & {
      days: readonly Temporal.PlainDate[];
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return stateAttributes(calendar.state);
}
</script>

<!-- prettier-ignore -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="calendar.state"
      :days="week.days"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot /><template v-for="(day, index) in week.days" :key="day.toString()"><slot name="day" :day="day" :index="index" /></template>
  </component>
  <tr
    v-else
    :data-disabled="own(calendar.state.disabled ? '' : undefined)"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    :ref="setElement"
  >
    <slot /><template v-for="(day, index) in week.days" :key="day.toString()"><slot name="day" :day="day" :index="index" /></template>
  </tr>
</template>
