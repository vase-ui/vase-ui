<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { dayAttributes, modifierAttributes } from './days';
import { dayKey, injectRequiredMonth } from './month';
import { injectCalendar } from './root';
import type { CalendarDayProps, CalendarDayState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<CalendarDayProps>();
defineSlots<{
  default?(scope: { state: CalendarDayState }): unknown;
  element?(scope: ElementSlotProps<CalendarDayState>): unknown;
}>();

const calendar = injectCalendar();
const month = injectRequiredMonth();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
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

// The attributes of the modifiers, then those of the developer.
const given = () => ({ ...modifierAttributes(state.value), ...attrs });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  const { value } = state;
  const on = (is: boolean) => (is ? '' : undefined);
  return mergeProps(
    {
      role: 'gridcell',
      'aria-selected': value.hidden ? undefined : String(value.selected),
      // `aria-disabled` is also on an unavailable day, so a disabled day keeps `data-disabled`.
      'aria-disabled': value.disabled || value.unavailable ? 'true' : undefined,
      'data-disabled': on(value.disabled),
      'data-hidden': on(value.hidden),
      'data-today': on(value.today),
      ...dayAttributes(value),
    },
    attrs,
  );
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <td
    v-else
    role="gridcell"
    :aria-selected="state.hidden ? undefined : state.selected ? 'true' : 'false'"
    :aria-disabled="state.disabled || state.unavailable ? 'true' : undefined"
    :data-disabled="state.disabled ? '' : undefined"
    :data-hidden="state.hidden ? '' : undefined"
    :data-today="state.today ? '' : undefined"
    :data-unavailable="state.unavailable ? '' : undefined"
    :data-outside-month="state.outsideMonth ? '' : undefined"
    :data-range-start="state.rangeStart ? '' : undefined"
    :data-range-end="state.rangeEnd ? '' : undefined"
    :data-range-middle="state.rangeMiddle ? '' : undefined"
    v-bind="given()"
    :ref="setElement"
  >
    <slot :state="state" />
  </td>
</template>
