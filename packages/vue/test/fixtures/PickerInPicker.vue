<script setup lang="ts">
import { DatePicker } from '../../src/date-picker';
import { Popover } from '../../src/popover';
import { TimeField } from '../../src/time-field';
import { TimePicker } from '../../src/time-picker';
import TestField from './TestField.vue';

type Props = Record<string, unknown>;

// A time picker in the popup of a date picker that has no field. `dateField` puts the date picker
// in a `Field.Root`, and `timeField` the time picker. With `noTimeField`, the time picker has only
// its trigger.
defineProps<{
  day: Temporal.PlainDate;
  time: Temporal.PlainTime;
  dateField?: Props;
  timeField?: Props;
  noTimeField?: boolean;
}>();
</script>

<template>
  <TestField :field="dateField">
    <DatePicker.Root locale="en-US" :default-value="day">
      <DatePicker.Trigger data-testid="date-trigger">
        <template #default="{ text }">{{ text }}</template>
      </DatePicker.Trigger>
      <Popover.Portal>
        <DatePicker.Positioner>
          <DatePicker.Popup data-testid="date-popup" aria-label="Choose a date">
            <TestField :field="timeField">
              <TimePicker.Root locale="en-US" :default-value="time">
                <TimePicker.Field v-if="!noTimeField" data-testid="time-field" style="width: 210px">
                  <TimeField.Input />
                </TimePicker.Field>
                <TimePicker.Trigger data-testid="time-trigger">
                  <template #default="{ text }">{{ text }}</template>
                </TimePicker.Trigger>
                <Popover.Portal>
                  <TimePicker.Positioner data-testid="time-positioner">
                    <TimePicker.Popup data-testid="time-popup" aria-label="Choose a time">
                      <TimePicker.List aria-label="Times" />
                    </TimePicker.Popup>
                  </TimePicker.Positioner>
                </Popover.Portal>
              </TimePicker.Root>
            </TestField>
          </DatePicker.Popup>
        </DatePicker.Positioner>
      </Popover.Portal>
    </DatePicker.Root>
  </TestField>
  <input id="before" aria-label="Before" style="position: fixed; right: 0; top: 0" />
  <button id="outside" style="position: fixed; right: 0; bottom: 0">Outside</button>
</template>
