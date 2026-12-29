<script setup lang="ts">
import { computed, onBeforeUnmount, provide, shallowReactive } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { register } from '../common/registry';
import { monthKey } from './month';
import { formatPage } from './pages';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarMonthProps, CalendarMonthState } from './types';

const props = defineProps<CalendarMonthProps>();
defineSlots<{
  default?(scope: { state: CalendarMonthState }): unknown;
  element?(scope: ElementSlotProps<CalendarMonthState>): unknown;
}>();

const calendar = injectCalendar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const captions = shallowReactive<{ readonly id: string }[]>([]);
const text = computed(() => formatPage(props.month, calendar.locale));
const state = computed<CalendarMonthState>(() => ({
  ...calendar.state,
  index: calendar.pages.findIndex((page) => page.first.equals(props.month.first)),
}));

provide(monthKey, {
  get page() {
    return props.month;
  },
  get text() {
    return text.value;
  },
  get captionId() {
    return captions[0]?.id;
  },
  addCaption: (caption) => register(captions, caption),
});

// A month that leaves in a `<Transition>` takes a click and the focus until its leave ends
// (test/measurements/calendar.test.ts). The calendar keeps one tab stop.
onBeforeUnmount(() => element.value?.setAttribute('inert', ''));

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return stateAttributes(state.value);
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :data-disabled="own(state.disabled ? '' : undefined)"
    :data-readonly="state.readonly ? '' : undefined"
    :data-invalid="state.invalid ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
