<script setup lang="ts">
import { computed, mergeProps, useAttrs, watch } from 'vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, type ElementSlotProps } from '../common/element';
import { formatText } from '../common/date-time/text';
import { isSameDay } from '../common/date-time/temporal';
import { withGivenLabels } from '../common/name';
import { dayAttributes, modifierAttributes } from './days';
import { injectDay } from './month';
import { injectCalendar } from './root';
import type { CalendarDayButtonProps, CalendarDayButtonState } from './types';

const FULL_DATE: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

defineOptions({ inheritAttrs: false });

const props = defineProps<CalendarDayButtonProps>();
defineSlots<{
  default?(scope: { state: CalendarDayButtonState; text: string }): unknown;
  element?(
    scope: ElementSlotProps<CalendarDayButtonState> & {
      text: string;
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const day = injectDay();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
// An unavailable day keeps the focus and takes no press.
const button = useButton({
  element,
  disabled: () => day.state.disabled || day.state.unavailable,
  focusableWhenDisabled: () => !day.state.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const text = computed(() => formatText(day.day, { day: 'numeric' }, calendar.locale));
const label = () => formatText(day.day, props.format ?? FULL_DATE, calendar.locale);
const tabindex = () => (calendar.tabStop && isSameDay(calendar.tabStop, day.day) ? 0 : -1);

watch(
  [element, () => day.day],
  ([target, date], _, onCleanup) => {
    if (target) onCleanup(calendar.addTarget({ date, element: target }));
  },
  { flush: 'post', immediate: true },
);

defineExpose({ element });

function onClick(event: MouseEvent) {
  if (!button.stopWhileDisabled(event)) calendar.press(day.day, event);
}

// The attributes of a range calendar and of the modifiers, then those of the developer.
function given() {
  const range = calendar.dayButtonProps(day.day);
  const others = { ...modifierAttributes(day.state), ...withGivenLabels(attrs) };
  return range ? mergeProps(range, others) : others;
}

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  const { state } = day;
  return button.mergeAttributes(
    {
      'aria-label': label(),
      'aria-current': state.today ? 'date' : undefined,
      tabindex: tabindex(),
      'data-selected': state.selected ? '' : undefined,
      ...dayAttributes(state),
      // A server and a browser can write a number in other ways.
      'data-allow-mismatch': 'text',
      onClick,
    },
    given(),
  );
}
</script>

<!-- Vue allows a text mismatch only for an element whose one child is the text, so the text has a
branch with no slot. Both branches bind by name. With one object in `v-bind`, the hydration keeps the
server's `aria-label`, and the mount and the update are slower. -->
<template>
  <template v-if="!day.state.hidden">
    <slot
      v-if="$slots.element"
      name="element"
      :props="elementProps()"
      :elementRef="setElement"
      :state="day.state"
      :text="text"
    />
    <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
      <slot :state="day.state" :text="text">{{ text }}</slot>
    </component>
    <button
      v-else-if="$slots.default"
      type="button"
      :aria-label="label()"
      :aria-current="day.state.today ? 'date' : undefined"
      :tabindex="tabindex()"
      :disabled="button.disabled.value && !button.focusable()"
      :aria-disabled="button.disabled.value && button.focusable() ? 'true' : undefined"
      :data-selected="day.state.selected ? '' : undefined"
      :data-unavailable="day.state.unavailable ? '' : undefined"
      :data-outside-month="day.state.outsideMonth ? '' : undefined"
      :data-range-start="day.state.rangeStart ? '' : undefined"
      :data-range-end="day.state.rangeEnd ? '' : undefined"
      :data-range-middle="day.state.rangeMiddle ? '' : undefined"
      data-allow-mismatch="text"
      :onClick="onClick"
      :onMousedown="button.stopWhileDisabled"
      :onMouseup="button.stopWhileDisabled"
      v-bind="given()"
      :ref="setElement"
    >
      <slot :state="day.state" :text="text">{{ text }}</slot>
    </button>
    <button
      v-else
      type="button"
      :aria-label="label()"
      :aria-current="day.state.today ? 'date' : undefined"
      :tabindex="tabindex()"
      :disabled="button.disabled.value && !button.focusable()"
      :aria-disabled="button.disabled.value && button.focusable() ? 'true' : undefined"
      :data-selected="day.state.selected ? '' : undefined"
      :data-unavailable="day.state.unavailable ? '' : undefined"
      :data-outside-month="day.state.outsideMonth ? '' : undefined"
      :data-range-start="day.state.rangeStart ? '' : undefined"
      :data-range-end="day.state.rangeEnd ? '' : undefined"
      :data-range-middle="day.state.rangeMiddle ? '' : undefined"
      data-allow-mismatch="text"
      :onClick="onClick"
      :onMousedown="button.stopWhileDisabled"
      :onMouseup="button.stopWhileDisabled"
      v-bind="given()"
      :ref="setElement"
    >
      {{ text }}
    </button>
  </template>
</template>
