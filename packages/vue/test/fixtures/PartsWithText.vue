<script setup lang="ts">
import { Calendar } from '../../src/calendar';
import { Meter } from '../../src/meter';
import { Progress } from '../../src/progress';
import { Slider } from '../../src/slider';
import { TimeClock } from '../../src/time-clock';
import { TimePicker } from '../../src/time-picker';

// Each part that writes a text of its own, with that text or with a default slot. The state props of
// the roots give the parts state attributes.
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
            <Calendar.GridBody>
              <template #week="{ week }">
                <Calendar.Week :week="week">
                  <Calendar.WeekNumber :week="week" data-testid="Calendar.WeekNumber">
                    <template v-if="slotted" #default>Text</template>
                  </Calendar.WeekNumber>
                  <template #day="{ day }">
                    <Calendar.Day :day="day">
                      <Calendar.DayButton data-testid="Calendar.DayButton">
                        <template v-if="slotted" #default>Text</template>
                      </Calendar.DayButton>
                    </Calendar.Day>
                  </template>
                </Calendar.Week>
              </template>
            </Calendar.GridBody>
          </Calendar.Grid>
        </Calendar.Month>
      </template>
    </Calendar.Months>
  </Calendar.Root>
  <Calendar.Root :default-month="month" default-view="month" disabled readonly invalid>
    <Calendar.MonthGrid>
      <template #row="{ months }">
        <Calendar.MonthGridRow>
          <Calendar.MonthCell
            v-for="cell in months"
            :key="cell.month"
            :month="cell"
            data-testid="Calendar.MonthCell"
          >
            <template v-if="slotted" #default>Text</template>
          </Calendar.MonthCell>
        </Calendar.MonthGridRow>
      </template>
    </Calendar.MonthGrid>
  </Calendar.Root>
  <Calendar.Root :default-month="month" default-view="year" disabled readonly invalid>
    <Calendar.YearGrid>
      <template #row="{ years }">
        <Calendar.YearGridRow>
          <Calendar.YearCell
            v-for="year in years"
            :key="year.year"
            :year="year"
            data-testid="Calendar.YearCell"
          >
            <template v-if="slotted" #default>Text</template>
          </Calendar.YearCell>
        </Calendar.YearGridRow>
      </template>
    </Calendar.YearGrid>
  </Calendar.Root>
  <Meter.Root :value="30">
    <Meter.Value data-testid="Meter.Value">
      <template v-if="slotted" #default>Text</template>
    </Meter.Value>
  </Meter.Root>
  <Progress.Root :value="30">
    <Progress.Value data-testid="Progress.Value">
      <template v-if="slotted" #default>Text</template>
    </Progress.Value>
  </Progress.Root>
  <Slider.Root :default-value="30" disabled>
    <Slider.Value data-testid="Slider.Value">
      <template v-if="slotted" #default>Text</template>
    </Slider.Value>
  </Slider.Root>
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
