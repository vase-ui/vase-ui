<script setup lang="ts" generic="Value extends DateValue = DateValue">
import { computed, provide } from 'vue';
import { displayCalendar } from '../common/date-time/displayCalendar';
import { assertTemporal, type DateValue } from '../common/date-time/temporal';
import { formatRangeText, fullOptions } from '../common/date-time/text';
import { mergeGetters, usePicker } from '../common/picker/root';
import { useLocale } from '../locale-provider/part';
import PopoverRoot from '../popover/PopoverRoot.vue';
import { dateRangePickerKey, sameRange, useRangeControl } from './root';
import type {
  DateRangePickerRootChangeEventDetails,
  DateRangePickerRootCommitEventDetails,
  DateRangePickerRootEmits,
  DateRangePickerRootProps,
  DateRangePickerRootValue,
} from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DateRangePickerRootProps<Value>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: false,
  modal: false,
  closeOnSelect: undefined,
});
const emit = defineEmits<DateRangePickerRootEmits<Value>>();
defineSlots<{ default?(): unknown }>();

assertTemporal('DateRangePicker.Root');

type Range = DateRangePickerRootValue;
const EMPTY: Range = [null, null];

const shownLocale = useLocale(() => props.locale);
const { picker, field, setPopover, popoverProps, close } = usePicker<Range, DateValue>(props, {
  emitChange: (value, details) =>
    emit(
      'valueChange',
      (value ?? EMPTY) as DateRangePickerRootValue<Value>,
      details as DateRangePickerRootChangeEventDetails,
    ),
  emitModel: (value) =>
    emit('update:modelValue', (value ?? EMPTY) as DateRangePickerRootValue<Value>),
  emitCommit: (value, details) =>
    emit(
      'valueCommitted',
      (value ?? EMPTY) as DateRangePickerRootValue<Value>,
      details as DateRangePickerRootCommitEventDetails,
    ),
  emitOpenChange: (open, details) => emit('openChange', open, details),
  emitOpen: (open) => emit('update:open', open),
  templateOf: ([start, end]) => start ?? end,
  same: sameRange,
  textOf: ([start, end]) =>
    start && end ? formatRangeText(start, end, fullOptions(start), shownLocale.value) : undefined,
  fallback: (today) =>
    props.referenceDate ??
    (props.granularity === undefined || props.granularity === 'day'
      ? today
      : today.toPlainDateTime()),
  closes: () => true,
  anchor: () => control.anchor,
});
const range = computed(() => picker.value ?? EMPTY);
const control = useRangeControl(field, () => range.value, {
  disabled: () => picker.disabled,
  readonly: () => picker.readonly,
});
provide(
  dateRangePickerKey,
  mergeGetters(mergeGetters(picker, control), {
    props,
    get calendar() {
      return displayCalendar(props.calendar, picker.template, shownLocale.value);
    },
    get range() {
      return range.value;
    },
  }),
);

defineExpose({
  /** Closes the popup with the reason `'imperative-action'`. */
  close,
});
</script>

<template>
  <PopoverRoot :ref="setPopover" v-bind="popoverProps()">
    <slot />
  </PopoverRoot>
</template>
