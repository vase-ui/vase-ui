<!-- @strictTemplates true -->
<script setup lang="ts">
import { expectType } from '#test-utils';
import { DatePicker } from '@vase-ui/vue/date-picker';
import { DateRangePicker } from '@vase-ui/vue/date-range-picker';
import { DateField } from '@vase-ui/vue/date-field';
import { TimeField } from '@vase-ui/vue/time-field';
import { TimePicker } from '@vase-ui/vue/time-picker';

const date = Temporal.PlainDate.from('2026-11-14');
const zoned = Temporal.ZonedDateTime.from('2026-11-14T09:30[Asia/Tokyo]');
const time = Temporal.PlainTime.from('09:30');
// A `|` in a template expression reads as a filter of Vue 2.
type MaybeText = string | undefined;
</script>

<template>
  <DatePicker.Root
    :model-value="zoned"
    @value-change="
      (value, details) => {
        expectType<Temporal.ZonedDateTime | null, typeof value>(value);
        expectType<DatePicker.Root.ChangeEventDetails, typeof details>(details);
      }
    "
    @value-committed="
      (value, details) => {
        expectType<Temporal.ZonedDateTime | null, typeof value>(value);
        expectType<DatePicker.Root.CommitEventDetails, typeof details>(details);
      }
    "
    @open-change="
      (open, details) => expectType<DatePicker.Root.OpenChangeEventDetails, typeof details>(details)
    "
  />
  <DateRangePicker.Root
    :default-value="[date, null]"
    @value-change="
      (value) => expectType<DateRangePicker.Root.Value<Temporal.PlainDate>, typeof value>(value)
    "
    @value-committed="
      (value, details) => {
        expectType<DateRangePicker.Root.Value<Temporal.PlainDate>, typeof value>(value);
        expectType<DateRangePicker.Root.CommitEventDetails, typeof details>(details);
      }
    "
  />
  <TimePicker.Root
    :default-value="time"
    @value-change="(value) => expectType<Temporal.PlainTime | null, typeof value>(value)"
    @value-committed="
      (value, details) => {
        expectType<Temporal.PlainTime | null, typeof value>(value);
        expectType<TimePicker.Root.CommitEventDetails, typeof details>(details);
      }
    "
  />
  <DateField.Root
    :default-value="date"
    @value-committed="
      (value, details) => {
        expectType<Temporal.PlainDate | null, typeof value>(value);
        expectType<DateField.Root.CommitEventDetails, typeof details>(details);
      }
    "
  />
  <TimeField.Root
    :default-value="time"
    @value-committed="
      (value, details) => {
        expectType<Temporal.PlainTime | null, typeof value>(value);
        expectType<TimeField.Root.CommitEventDetails, typeof details>(details);
      }
    "
  />

  <!-- @vue-expect-error The root owns the limits of the calendar. -->
  <DatePicker.Calendar :min="date" />
  <!-- @vue-expect-error The root owns the value of the field. -->
  <DatePicker.Field :model-value="date" />
  <!-- @vue-expect-error The root owns the value of the clock. -->
  <TimePicker.Clock :model-value="time" />
  <DatePicker.Calendar
    :number-of-months="2"
    @month-change="(month) => expectType<Temporal.PlainYearMonth, typeof month>(month)"
  />
  <TimePicker.Clock :minute-step="5" @value-committed="(value) => value" />

  <DatePicker.Trigger v-slot="{ text }">
    <span :title="(expectType<MaybeText, typeof text>(text), text)" />
  </DatePicker.Trigger>
  <DateRangePicker.Trigger v-slot="{ text }">
    <span :title="(expectType<MaybeText, typeof text>(text), text)" />
  </DateRangePicker.Trigger>
  <TimePicker.Item v-slot="{ text }" :time="time">
    <span :title="(expectType<string, typeof text>(text), text)" />
  </TimePicker.Item>
</template>
