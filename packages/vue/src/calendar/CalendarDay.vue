<script setup lang="ts">
import { computed, provide } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { dayAttributes } from './days';
import { dayKey, injectRequiredMonth } from './month';
import { injectCalendar } from './root';
import type { CalendarDayProps, CalendarDayState } from './types';

const props = defineProps<CalendarDayProps>();
defineSlots<{
  default?(scope: { state: CalendarDayState }): unknown;
  element?(scope: ElementSlotProps<CalendarDayState>): unknown;
}>();

const calendar = injectCalendar();
const month = injectRequiredMonth();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed(() => calendar.dayState(props.day, month.page));

provide(dayKey, {
  get day() {
    return props.day;
  },
  get state() {
    return state.value;
  },
});

defineExpose({ element });

// The attributes of the element. They are one object, because the developer names the modifiers.
function ownProps(): Record<string, unknown> {
  const { value } = state;
  const on = (is: boolean) => (is ? '' : undefined);
  return {
    role: 'gridcell',
    'aria-selected': value.hidden ? undefined : String(value.selected),
    // `aria-disabled` is also on an unavailable day, so a disabled day keeps `data-disabled`.
    'aria-disabled': value.disabled || value.unavailable ? 'true' : undefined,
    'data-disabled': on(value.disabled),
    'data-hidden': on(value.hidden),
    'data-today': on(value.today),
    ...dayAttributes(value),
  };
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <td v-else v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </td>
</template>
