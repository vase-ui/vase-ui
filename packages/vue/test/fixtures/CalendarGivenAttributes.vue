<script setup lang="ts">
import { computed } from 'vue';
import { Calendar } from '../../src/calendar';
import { RangeCalendar } from '../../src/range-calendar';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A calendar with one week, or with one cell of the grid of months or years, for
// `testGivenAttributes`. A calendar with no button of the test is disabled and read-only, so that
// each part shows its state.
const props = defineProps<GivenAttributesProps>();

const isIn = (...names: string[]) => names.some((name) => props.part === `Calendar.${name}`);
const inRange = computed(() => props.part === 'RangeCalendar.Root');
const root = computed(() => ({
  defaultMonth: Temporal.PlainYearMonth.from('2027-03'),
  ...(isIn('MonthGrid', 'MonthGridRow', 'MonthCell') && { defaultView: 'month' }),
  ...(isIn('YearGrid', 'YearGridRow', 'YearCell') && { defaultView: 'year' }),
  modifiers: { holiday: () => true },
  invalid: true,
  disabled: props.tag !== 'button' && props.tag !== 'select',
  readonly: props.tag !== 'button',
  onValueChange: props.onAct,
  onMonthChange: props.onAct,
}));
</script>

<template>
  <PartInShape
    :is="inRange ? RangeCalendar.Root : Calendar.Root"
    v-bind="shapeOf(props, inRange ? part : 'Calendar.Root', root)"
  >
    <PartInShape :is="Calendar.PreviousButton" v-bind="shapeOf(props, 'Calendar.PreviousButton')" />
    <PartInShape :is="Calendar.NextButton" v-bind="shapeOf(props, 'Calendar.NextButton')" />
    <PartInShape :is="Calendar.ViewTrigger" v-bind="shapeOf(props, 'Calendar.ViewTrigger')" />
    <PartInShape :is="Calendar.MonthSelect" v-bind="shapeOf(props, 'Calendar.MonthSelect')">
      <option>Part</option>
    </PartInShape>
    <PartInShape :is="Calendar.YearSelect" v-bind="shapeOf(props, 'Calendar.YearSelect')">
      <option>Part</option>
    </PartInShape>
    <PartInShape
      :is="Calendar.MonthGrid"
      v-if="isIn('MonthGrid')"
      v-bind="shapeOf(props, 'Calendar.MonthGrid')"
    />
    <Calendar.MonthGrid v-else :columns="12">
      <template #row="{ months }">
        <PartInShape :is="Calendar.MonthGridRow" v-bind="shapeOf(props, 'Calendar.MonthGridRow')">
          <PartInShape
            :is="Calendar.MonthCell"
            v-bind="shapeOf(props, 'Calendar.MonthCell', { month: months[2] })"
          />
        </PartInShape>
      </template>
    </Calendar.MonthGrid>
    <PartInShape
      :is="Calendar.YearGrid"
      v-if="isIn('YearGrid')"
      v-bind="shapeOf(props, 'Calendar.YearGrid')"
    />
    <Calendar.YearGrid v-else :columns="12">
      <template #row="{ years }">
        <PartInShape :is="Calendar.YearGridRow" v-bind="shapeOf(props, 'Calendar.YearGridRow')">
          <PartInShape
            :is="Calendar.YearCell"
            v-bind="shapeOf(props, 'Calendar.YearCell', { year: years[3] })"
          />
        </PartInShape>
      </template>
    </Calendar.YearGrid>
    <PartInShape
      :is="Calendar.Months"
      v-if="isIn('Months')"
      v-bind="shapeOf(props, 'Calendar.Months')"
    />
    <Calendar.Months v-else>
      <template #month="{ month }">
        <PartInShape :is="Calendar.Month" v-bind="shapeOf(props, 'Calendar.Month', { month })">
          <PartInShape :is="Calendar.Caption" v-bind="shapeOf(props, 'Calendar.Caption')" />
          <PartInShape :is="Calendar.Grid" v-bind="shapeOf(props, 'Calendar.Grid')">
            <PartInShape :is="Calendar.GridHeader" v-bind="shapeOf(props, 'Calendar.GridHeader')">
              <PartInShape
                :is="Calendar.GridHeaderRow"
                v-bind="shapeOf(props, 'Calendar.GridHeaderRow')"
              >
                <PartInShape
                  :is="Calendar.WeekNumberHeader"
                  v-bind="shapeOf(props, 'Calendar.WeekNumberHeader')"
                />
                <PartInShape
                  :is="Calendar.Weekday"
                  v-bind="shapeOf(props, 'Calendar.Weekday', { weekday: 1 })"
                />
              </PartInShape>
            </PartInShape>
            <PartInShape
              :is="Calendar.GridBody"
              v-if="isIn('GridBody')"
              v-bind="shapeOf(props, 'Calendar.GridBody')"
            >
              <tr></tr>
            </PartInShape>
            <Calendar.GridBody v-else>
              <template #week="{ week, index }">
                <PartInShape
                  :is="Calendar.Week"
                  v-if="index === 0"
                  v-bind="shapeOf(props, 'Calendar.Week', { week })"
                >
                  <PartInShape
                    :is="Calendar.WeekNumber"
                    v-bind="shapeOf(props, 'Calendar.WeekNumber', { week })"
                  />
                  <PartInShape
                    :is="Calendar.Day"
                    v-bind="shapeOf(props, 'Calendar.Day', { day: month.first })"
                  >
                    <PartInShape
                      :is="Calendar.DayButton"
                      v-bind="shapeOf(props, 'Calendar.DayButton')"
                    />
                  </PartInShape>
                </PartInShape>
              </template>
            </Calendar.GridBody>
          </PartInShape>
        </PartInShape>
      </template>
    </Calendar.Months>
    <PartInShape :is="Calendar.Footer" v-bind="shapeOf(props, 'Calendar.Footer')" />
  </PartInShape>
</template>
