<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { gridKey } from './cell';
import { formatFieldName, getRows } from './pages';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarMonthGridProps, CalendarMonthGridState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarMonthGridProps>(), { columns: 3 });
defineSlots<{
  /** One row of cells. */
  row?(scope: { months: Temporal.PlainYearMonth[]; index: number }): unknown;
  element?(
    scope: ElementSlotProps<CalendarMonthGridState> & {
      rows: readonly Temporal.PlainYearMonth[][];
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const label = computed(() => formatFieldName('month', calendar.locale));
const multiselectable = computed(() => calendar.multiselectable && calendar.selectsMonths);
const shown = computed(() => calendar.view === 'month');
const columnCount = computed(() => Math.max(1, Math.floor(props.columns)));
const rows = computed(() => getRows(calendar.monthCells, columnCount.value));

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
      'aria-multiselectable': multiselectable.value ? 'true' : undefined,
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
    <template v-for="(months, index) in rows" :key="months[0]?.toString()"><slot name="row" :months="months" :index="index" /></template>
  </component>
  <div
    v-else-if="shown"
    role="grid"
    :aria-label="label"
    :aria-multiselectable="multiselectable ? 'true' : undefined"
    :data-disabled="calendar.state.disabled ? '' : undefined"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <template v-for="(months, index) in rows" :key="months[0]?.toString()"><slot name="row" :months="months" :index="index" /></template>
  </div>
</template>
