<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarMonthsProps, CalendarMonthsState, CalendarPage } from './types';

defineProps<CalendarMonthsProps>();
defineSlots<{
  /** One month of the page. The months render by their place, so a month part stays when the page moves. */
  month?(scope: { month: CalendarPage; index: number }): unknown;
  element?(
    scope: ElementSlotProps<CalendarMonthsState> & {
      months: readonly CalendarPage[];
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const shown = computed(() => calendar.view === 'day');
const state = computed<CalendarMonthsState>(() => ({
  ...calendar.state,
  navigationDirection: calendar.navigationDirection,
}));

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    ...stateAttributes(state.value),
    'data-navigation-direction': state.value.navigationDirection,
  };
}
</script>

<!-- prettier-ignore -->
<template>
  <MergedProps v-if="shown && $slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="state"
      :months="calendar.pages"
    />
  </MergedProps>
  <component :is="as" v-else-if="shown && as" v-bind="own(ownProps())" :ref="setElement">
    <template v-for="(month, index) in calendar.pages" :key="index"><slot name="month" :month="month" :index="index" /></template>
  </component>
  <div
    v-else-if="shown"
    :data-disabled="own(state.disabled ? '' : undefined)"
    :data-readonly="state.readonly ? '' : undefined"
    :data-invalid="state.invalid ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :data-navigation-direction="state.navigationDirection"
    :ref="setElement"
  >
    <template v-for="(month, index) in calendar.pages" :key="index"><slot name="month" :month="month" :index="index" /></template>
  </div>
</template>
