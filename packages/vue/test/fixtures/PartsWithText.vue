<script setup lang="ts">
import { Calendar } from '../../src/calendar';
import { TimeClock } from '../../src/time-clock';
import { TimePicker } from '../../src/time-picker';

// Each part that writes a text of its own, with that text or with a default slot. The disabled and
// read-only roots give each part its state.
defineProps<{ slotted: boolean }>();
const month = Temporal.PlainYearMonth.from('2027-03');
const time = Temporal.PlainTime.from('09:30');
</script>

<template>
  <Calendar.Root :default-month="month" disabled readonly invalid>
    <Calendar.ViewTrigger data-testid="Calendar.ViewTrigger">
      <template v-if="slotted" #default>Text</template>
    </Calendar.ViewTrigger>
    <Calendar.Months>
      <template #month="{ month: page }">
        <Calendar.Month :month="page">
          <Calendar.Caption id="caption" data-testid="Calendar.Caption">
            <template v-if="slotted" #default>Text</template>
          </Calendar.Caption>
          <Calendar.Grid>
            <Calendar.GridHeader>
              <Calendar.GridHeaderRow>
                <Calendar.Weekday :weekday="1" data-testid="Calendar.Weekday">
                  <template v-if="slotted" #default>Text</template>
                </Calendar.Weekday>
              </Calendar.GridHeaderRow>
            </Calendar.GridHeader>
          </Calendar.Grid>
        </Calendar.Month>
      </template>
    </Calendar.Months>
  </Calendar.Root>
  <TimeClock.Root :default-value="time" :hour-cycle="12" disabled readonly>
    <TimeClock.ViewTrigger view="hour" aria-label="Hour" data-testid="TimeClock.ViewTrigger">
      <template v-if="slotted" #default>Text</template>
    </TimeClock.ViewTrigger>
    <TimeClock.DayPeriod value="am" data-testid="TimeClock.DayPeriod">
      <template v-if="slotted" #default>Text</template>
    </TimeClock.DayPeriod>
    <TimeClock.Face>
      <TimeClock.Number :number="{ value: 9, inner: false }" data-testid="TimeClock.Number">
        <template v-if="slotted" #default>Text</template>
      </TimeClock.Number>
    </TimeClock.Face>
  </TimeClock.Root>
  <TimePicker.Root :default-value="time" :hour-cycle="12" disabled>
    <TimePicker.List>
      <template #item>
        <TimePicker.Item :time="time" data-testid="TimePicker.Item">
          <template v-if="slotted" #default>Text</template>
        </TimePicker.Item>
      </template>
    </TimePicker.List>
    <TimePicker.Column unit="hour">
      <template #item>
        <TimePicker.ColumnItem :value="9" data-testid="TimePicker.ColumnItem">
          <template v-if="slotted" #default>Text</template>
        </TimePicker.ColumnItem>
      </template>
    </TimePicker.Column>
  </TimePicker.Root>
</template>
