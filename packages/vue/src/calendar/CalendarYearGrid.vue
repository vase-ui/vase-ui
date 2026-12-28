<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { gridKey } from './cell';
import { formatFieldName, getRows } from './pages';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarYearGridProps, CalendarYearGridState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarYearGridProps>(), { columns: 3 });
defineSlots<{
  /** One row of cells. */
  row?(scope: { years: Temporal.PlainYearMonth[]; index: number }): unknown;
  element?(
    scope: ElementSlotProps<CalendarYearGridState> & {
      rows: readonly Temporal.PlainYearMonth[][];
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const label = computed(() => formatFieldName('year', calendar.locale));
const shown = computed(() => calendar.view === 'year');
const columnCount = computed(() => Math.max(1, Math.floor(props.columns)));
const rows = computed(() => getRows(calendar.yearCells, columnCount.value));

provide(gridKey, {
  get columns() {
    return columnCount.value;
  },
});

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      role: 'grid',
      'aria-label': label.value,
      ...stateAttributes(calendar.state),
    },
    withGivenLabels(attrs),
  );
}
</script>

<!-- prettier-ignore -->
<template>
  <slot
    v-if="shown && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="calendar.state"
    :rows="rows"
  />
  <component :is="as" v-else-if="shown && as" v-bind="elementProps()" :ref="setElement">
    <template v-for="(years, index) in rows" :key="years[0]?.toString()"><slot name="row" :years="years" :index="index" /></template>
  </component>
  <div
    v-else-if="shown"
    role="grid"
    :aria-label="label"
    :data-disabled="calendar.state.disabled ? '' : undefined"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <template v-for="(years, index) in rows" :key="years[0]?.toString()"><slot name="row" :years="years" :index="index" /></template>
  </div>
</template>
