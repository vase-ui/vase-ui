<script setup lang="ts">
import type { ElementSlotProps } from '../common/element';
import { useCell } from './cell';
import type { CalendarYearCellProps, CalendarYearCellState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarYearCellProps>(), { format: 'numeric' });
defineSlots<{
  default?(scope: { state: CalendarYearCellState; text: string }): unknown;
  element?(
    scope: ElementSlotProps<CalendarYearCellState> & {
      text: string;
    },
  ): unknown;
}>();

const { element, setElement, state, text, tabindex, onClick, button, given, elementProps } =
  useCell(props, {
    unit: 'year',
    cell: () => props.year,
    format: () => ({ year: props.format }),
  });

defineExpose({ element });
</script>

<!-- Vue allows a text mismatch only for an element whose one child is the text, so the text has a
branch with no slot. Both branches bind by name, which is faster than one object in `v-bind`. -->
<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
    :text="text"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" :text="text">{{ text }}</slot>
  </component>
  <button
    v-else-if="$slots.default"
    type="button"
    role="gridcell"
    :aria-selected="state.selected ? 'true' : 'false'"
    :aria-current="state.current ? 'date' : undefined"
    :tabindex="tabindex()"
    data-allow-mismatch="text"
    :disabled="button.disabled.value"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    v-bind="given()"
    :ref="setElement"
  >
    <slot :state="state" :text="text">{{ text }}</slot>
  </button>
  <button
    v-else
    type="button"
    role="gridcell"
    :aria-selected="state.selected ? 'true' : 'false'"
    :aria-current="state.current ? 'date' : undefined"
    :tabindex="tabindex()"
    data-allow-mismatch="text"
    :disabled="button.disabled.value"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    v-bind="given()"
    :ref="setElement"
  >
    {{ text }}
  </button>
</template>
