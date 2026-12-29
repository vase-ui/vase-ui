<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { formatFieldName } from './pages';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarWeekNumberHeaderProps, CalendarWeekNumberHeaderState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<CalendarWeekNumberHeaderProps>();
defineSlots<{
  default?(scope: { state: CalendarWeekNumberHeaderState }): unknown;
  element?(scope: ElementSlotProps<CalendarWeekNumberHeaderState>): unknown;
}>();

const calendar = injectCalendar();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const label = computed(() => formatFieldName('weekOfYear', calendar.locale));

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      scope: 'col',
      'aria-label': label.value,
      ...stateAttributes(calendar.state),
    },
    withGivenLabels(attrs),
  );
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="calendar.state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="calendar.state" />
  </component>
  <th
    v-else
    scope="col"
    :aria-label="label"
    :data-disabled="calendar.state.disabled ? '' : undefined"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="calendar.state" />
  </th>
</template>
