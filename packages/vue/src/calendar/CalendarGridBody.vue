<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectRequiredMonth } from './month';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarGridBodyProps, CalendarGridBodyState, CalendarWeek } from './types';

defineProps<CalendarGridBodyProps>();
defineSlots<{
  /** One week of the month. */
  week?(scope: { week: CalendarWeek; index: number }): unknown;
  element?(
    scope: ElementSlotProps<CalendarGridBodyState> & {
      weeks: readonly CalendarWeek[];
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const month = injectRequiredMonth();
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
      :weeks="month.page.weeks"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <template v-for="(week, index) in month.page.weeks" :key="week.start.toString()"><slot name="week" :week="week" :index="index" /></template>
  </component>
  <tbody
    v-else
    :data-disabled="own(calendar.state.disabled ? '' : undefined)"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    :ref="setElement"
  >
    <template v-for="(week, index) in month.page.weeks" :key="week.start.toString()"><slot name="week" :week="week" :index="index" /></template>
  </tbody>
</template>
