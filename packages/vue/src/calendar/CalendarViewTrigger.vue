<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarViewTriggerProps, CalendarViewTriggerState } from './types';

const props = withDefaults(defineProps<CalendarViewTriggerProps>(), {
  view: 'year',
  disabled: false,
});
defineSlots<{
  default?(scope: { state: CalendarViewTriggerState; text: string }): unknown;
  element?(
    scope: ElementSlotProps<CalendarViewTriggerState> & {
      text: string;
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
// A calendar of weeks or days, and a range calendar, show days only.
const button = useButton({
  element,
  disabled: () => props.disabled || calendar.state.disabled || !calendar.hasViews,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const state = computed<CalendarViewTriggerState>(() => ({
  ...calendar.state,
  disabled: button.disabled.value,
  view: props.view,
  active: calendar.view === props.view,
}));
const text = computed(() => calendar.label);

function onClick(event: MouseEvent) {
  if (!button.stopWhileDisabled(event)) calendar.toggleView(props.view, event);
}

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({
    // The text changes in place when the page moves, so a screen reader reads it.
    'aria-live': 'polite',
    // A server and a browser write a range of years with other spaces
    // (test/measurements/calendar.test.ts).
    'data-allow-mismatch': 'text',
    'data-active': state.value.active ? '' : undefined,
    ...stateAttributes(state.value, ['disabled']),
    onClick,
  });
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
  <button v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" :text="text" />
  </button>
  <button
    v-else
    :type="own('button')"
    :aria-live="own('polite')"
    :data-allow-mismatch="own('text')"
    :disabled="state.disabled"
    :data-active="state.active ? '' : undefined"
    :data-readonly="state.readonly ? '' : undefined"
    :data-invalid="state.invalid ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    {{ text }}
  </button>
</template>
