<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { toPlainTime } from '../common/date-time/temporal';
import { formatText } from '../common/date-time/text';
import { injectListbox, listKey } from './listbox';
import { useOption } from './option';
import { injectTimePicker } from './root';
import { hourCycleOption } from './times';
import type { TimePickerItemProps, TimePickerItemState } from './types';
import type { ElementSlotProps } from '../common/element';

const props = withDefaults(defineProps<TimePickerItemProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: TimePickerItemState; text: string }): unknown;
  element?(scope: ElementSlotProps<TimePickerItemState> & { text: string }): unknown;
}>();

const picker = injectTimePicker('Item');
const list = injectListbox(listKey, 'Item', 'List');
const option = useOption(picker, list, {
  part: 'Item',
  key: () => props.time.toString(),
  selected: () =>
    picker.value !== null &&
    Temporal.PlainTime.compare(toPlainTime(picker.value), props.time) === 0,
  ownDisabled: () => props.disabled,
  disabled: () => props.disabled,
  time: () => props.time,
  as: () => props.as,
});
const { setElement, own, button, state, tabindex, onClick, ownProps } = option;
const text = computed(() =>
  formatText(
    props.time,
    { hour: 'numeric', minute: '2-digit', hourCycle: hourCycleOption(picker.props.hourCycle) },
    picker.locale,
  ),
);

defineExpose({ element: option.element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" :text="text" />
  </MergedProps>
  <component :is="as" v-else-if="as && $slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" :text="text" />
  </component>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">{{
    text
  }}</component>
  <button v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" :text="text" />
  </button>
  <button
    v-else
    :type="own('button')"
    :role="own('option')"
    :aria-selected="state.selected ? 'true' : 'false'"
    :tabindex="tabindex()"
    :data-allow-mismatch="own('text')"
    :disabled="state.disabled"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    {{ text }}
  </button>
</template>
