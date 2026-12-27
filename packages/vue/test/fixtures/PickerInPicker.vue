<script setup lang="ts">
import { DatePicker } from '../../src/date-picker';
import { Popover } from '../../src/popover';
import { TimeField } from '../../src/time-field';
import { TimePicker } from '../../src/time-picker';

// A time picker in the popup of a date picker that has no field.
defineProps<{ day: Temporal.PlainDate; time: Temporal.PlainTime }>();
</script>

<template>
  <DatePicker.Root locale="en-US" :default-value="day">
    <DatePicker.Trigger data-testid="date-trigger">
      <template #default="{ text }">{{ text }}</template>
    </DatePicker.Trigger>
    <Popover.Portal>
      <DatePicker.Positioner>
        <DatePicker.Popup data-testid="date-popup" aria-label="Choose a date">
          <TimePicker.Root locale="en-US" :default-value="time">
            <TimePicker.Field data-testid="time-field" style="width: 210px">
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
        </DatePicker.Popup>
      </DatePicker.Positioner>
    </Popover.Portal>
  </DatePicker.Root>
</template>
