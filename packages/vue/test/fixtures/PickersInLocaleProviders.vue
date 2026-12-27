<script setup lang="ts">
import { DatePicker } from '../../src/date-picker';
import { DateRangePicker } from '../../src/date-range-picker';
import { LocaleProvider } from '../../src/locale-provider';
import { TimePicker } from '../../src/time-picker';

// The three pickers with no `locale` prop. One provider is around the roots, and the other one is
// between each root and its trigger.
defineProps<{ locales: { root: string; trigger: string } }>();

const start = Temporal.PlainDate.from('2026-11-18');
const end = Temporal.PlainDate.from('2026-11-20');
const time = Temporal.PlainTime.from('15:04');
</script>

<template>
  <LocaleProvider :locale="locales.root">
    <DatePicker.Root :default-value="start">
      <LocaleProvider :locale="locales.trigger">
        <DatePicker.Trigger data-testid="date">
          <template #default="{ text }">{{ text }}</template>
        </DatePicker.Trigger>
      </LocaleProvider>
    </DatePicker.Root>
    <DateRangePicker.Root :default-value="[start, end]">
      <LocaleProvider :locale="locales.trigger">
        <DateRangePicker.Trigger data-testid="range">
          <template #default="{ text }">{{ text }}</template>
        </DateRangePicker.Trigger>
      </LocaleProvider>
    </DateRangePicker.Root>
    <TimePicker.Root :default-value="time">
      <LocaleProvider :locale="locales.trigger">
        <TimePicker.Trigger data-testid="time">
          <template #default="{ text }">{{ text }}</template>
        </TimePicker.Trigger>
      </LocaleProvider>
    </TimePicker.Root>
  </LocaleProvider>
</template>
