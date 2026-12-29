<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { formatNumber } from '../common/formatNumber';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarWeekNumberProps, CalendarWeekNumberState } from './types';

const props = defineProps<CalendarWeekNumberProps>();
defineSlots<{
  default?(scope: { state: CalendarWeekNumberState; text: string }): unknown;
  element?(
    scope: ElementSlotProps<CalendarWeekNumberState> & {
      text: string;
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<CalendarWeekNumberState>(() => ({
  ...calendar.state,
  weekNumber: calendar.weekNumber(props.week),
}));
const text = computed(() => formatNumber(state.value.weekNumber, calendar.locale));

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    scope: 'row',
    'data-week-number': String(state.value.weekNumber),
    // A server and a browser can write a number in other ways.
    'data-allow-mismatch': 'text',
    ...stateAttributes(state.value),
  };
}
</script>

<!-- Vue allows a text mismatch only for an element whose one child is the text, so the text has a
branch with no slot. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" :text="text" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" :text="text">{{ text }}</slot>
  </component>
  <th v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" :text="text">{{ text }}</slot>
  </th>
  <th
    v-else
    :scope="own('row')"
    :data-week-number="state.weekNumber"
    :data-allow-mismatch="own('text')"
    :data-disabled="state.disabled ? '' : undefined"
    :data-readonly="state.readonly ? '' : undefined"
    :data-invalid="state.invalid ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :ref="setElement"
  >
    {{ text }}
  </th>
</template>
