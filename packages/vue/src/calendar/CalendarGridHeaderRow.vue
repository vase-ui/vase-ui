<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { DayOfWeek } from '../common/date-time/temporal';
import { injectMonth } from './month';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarGridHeaderRowProps, CalendarGridHeaderRowState } from './types';

defineProps<CalendarGridHeaderRowProps>();
defineSlots<{
  /** The content before the names of the days, such as `Calendar.WeekNumberHeader`. */
  default?(): unknown;
  /** One day of the week, from the first day of the week. */
  weekday?(scope: { weekday: DayOfWeek; index: number }): unknown;
  element?(
    scope: ElementSlotProps<CalendarGridHeaderRowState> & {
      weekdays: readonly DayOfWeek[];
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const month = injectMonth();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const weekdays = computed(() => (month?.page ?? calendar.pages[0])?.weekdays ?? []);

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
      :weekdays="weekdays"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot /><template v-for="(weekday, index) in weekdays" :key="weekday"><slot name="weekday" :weekday="weekday" :index="index" /></template>
  </component>
  <tr
    v-else
    :data-disabled="own(calendar.state.disabled ? '' : undefined)"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    :ref="setElement"
  >
    <slot /><template v-for="(weekday, index) in weekdays" :key="weekday"><slot name="weekday" :weekday="weekday" :index="index" /></template>
  </tr>
</template>
