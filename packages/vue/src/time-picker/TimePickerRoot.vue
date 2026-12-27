<script setup lang="ts" generic="Value extends TimePickerRootValue = Temporal.PlainTime">
import { computed, provide } from 'vue';
import { hourCycleOf } from '../common/date-time/format';
import { assertTemporal, sameTemporal, toPlainTime } from '../common/date-time/temporal';
import { mergeGetters, usePicker } from '../common/picker/root';
import { useLocale } from '../locale-provider/part';
import PopoverRoot from '../popover/PopoverRoot.vue';
import { timePickerKey } from './root';
import { triggerText } from './times';
import type {
  TimePickerRootChangeEventDetails,
  TimePickerRootCommitEventDetails,
  TimePickerRootEmits,
  TimePickerRootProps,
  TimePickerRootValue,
} from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TimePickerRootProps<Value>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: false,
  modal: false,
  closeOnSelect: undefined,
  granularity: 'minute',
});
const emit = defineEmits<TimePickerRootEmits<Value>>();
defineSlots<{ default?(): unknown }>();

assertTemporal('TimePicker.Root');

const shownLocale = useLocale(() => props.locale);
const { picker, setPopover, popoverProps, close } = usePicker<TimePickerRootValue>(props, {
  emitChange: (value, details) =>
    emit('valueChange', value as Value | null, details as TimePickerRootChangeEventDetails),
  emitModel: (value) => emit('update:modelValue', value as Value | null),
  emitCommit: (value, details) =>
    emit('valueCommitted', value as Value | null, details as TimePickerRootCommitEventDetails),
  emitOpenChange: (open, details) => emit('openChange', open, details),
  emitOpen: (open) => emit('update:open', open),
  same: sameTemporal,
  textOf: (value) => triggerText(value, props, shownLocale.value),
  fallback: () => props.referenceDate ?? new Temporal.PlainTime(),
  closes: () => true,
});
const shownHourCycle = computed(() => props.hourCycle ?? hourCycleOf(shownLocale.value));
const time = computed(() => {
  const like = picker.value ?? props.referenceDate;
  return like ? toPlainTime(like) : new Temporal.PlainTime();
});
provide(
  timePickerKey,
  mergeGetters(picker, {
    props,
    get locale() {
      return shownLocale.value;
    },
    get hourCycle() {
      return shownHourCycle.value;
    },
    get time() {
      return time.value;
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
