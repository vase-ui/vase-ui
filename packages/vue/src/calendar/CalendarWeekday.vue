<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { formatWeekday } from './pages';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarWeekdayProps, CalendarWeekdayState } from './types';

const props = withDefaults(defineProps<CalendarWeekdayProps>(), { format: 'short' });
defineSlots<{
  default?(scope: { state: CalendarWeekdayState; text: string }): unknown;
  element?(
    scope: ElementSlotProps<CalendarWeekdayState> & {
      text: string;
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const text = computed(() => formatWeekday(props.weekday, props.format, calendar.locale));
const abbr = () => formatWeekday(props.weekday, 'long', calendar.locale);

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    scope: 'col',
    abbr: abbr(),
    // A server and a browser can have other names of the days (test/measurements/calendar.test.ts).
    'data-allow-mismatch': 'text',
    ...stateAttributes(calendar.state),
  };
}
</script>

<!-- Vue allows a text mismatch only for an element whose one child is the text, so the text has a
branch with no slot. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="calendar.state"
      :text="text"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="calendar.state" :text="text">{{ text }}</slot>
  </component>
  <th v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="calendar.state" :text="text" />
  </th>
  <th
    v-else
    :scope="own('col')"
    :abbr="abbr()"
    :data-allow-mismatch="own('text')"
    :data-disabled="calendar.state.disabled ? '' : undefined"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    :ref="setElement"
  >
    {{ text }}
  </th>
</template>
