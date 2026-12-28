<script setup lang="ts">
import { computed, useAttrs, useSlots } from 'vue';
import { useButton } from '../common/button';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { getDisplayNames } from '../common/displayNames';
import { useAsTag, useElement, type ElementSlotProps } from '../common/element';
import { formatNumber } from '../common/formatNumber';
import { withGivenLabels } from '../common/name';
import { useAttributesAfterMount } from '../common/writeAttributes';
import { clockAttributes, injectClock } from './clock';
import type { TimeClockViewTriggerProps, TimeClockViewTriggerState } from './types';
import { faceNumberOf } from './views';

defineOptions({ inheritAttrs: false });

const props = defineProps<TimeClockViewTriggerProps>();
defineSlots<{
  default?(scope: { state: TimeClockViewTriggerState }): unknown;
  element?(scope: ElementSlotProps<TimeClockViewTriggerState>): unknown;
}>();

const attrs = useAttrs();
const slots = useSlots();
const clock = injectClock();
const { element, setElement } = useElement<HTMLElement>();
// A trigger works in a read-only clock: it only shows another view.
const button = useButton({
  element,
  disabled: () => clock.state.disabled,
  tag: useAsTag(() => props.as, 'button'),
  type: 'button',
});
const state = computed<TimeClockViewTriggerState>(() => ({
  ...clock.state,
  disabled: button.disabled.value,
  active: clock.view === props.view,
}));
// A clock with no value shows a placeholder, as an empty field does.
const text = computed(() =>
  clock.state.empty
    ? '--'
    : formatNumber(faceNumberOf(props.view, clock.hourCycle, clock.time).value, clock.locale, {
        minimumIntegerDigits: 2,
        useGrouping: false,
      }),
);

// The text is a number, so the name says its unit.
function label() {
  if (slots.default) return undefined;
  const unit = getDisplayNames(clock.locale, { type: 'dateTimeField' }).of(props.view);
  return clock.state.empty ? unit : `${unit} ${text.value}`;
}

function onClick(event: MouseEvent) {
  if (button.stopWhileDisabled(event)) return;
  clock.setView(props.view, createChangeEventDetails('trigger-press', event));
}

useAttributesAfterMount(element, elementProps, () => props.as);

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return button.mergeAttributes(
    {
      'aria-label': label(),
      'aria-pressed': state.value.active ? 'true' : 'false',
      ...clockAttributes(clock.state),
      // CSS has `:disabled`.
      'data-disabled': undefined,
      onClick,
    },
    withGivenLabels(attrs),
  );
}
</script>

<!-- Vue allows a text mismatch only for an element whose one child is the text, so the text has a
branch with no slot. -->
<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state">{{ text }}</slot>
  </component>
  <button v-else-if="$slots.default" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </button>
  <button
    v-else
    type="button"
    :disabled="state.disabled"
    :aria-label="label()"
    :aria-pressed="state.active ? 'true' : 'false'"
    :data-view="state.view"
    :data-readonly="state.readonly ? '' : undefined"
    :data-dragging="state.dragging ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    {{ text }}
  </button>
</template>
