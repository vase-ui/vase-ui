<script setup lang="ts">
import { TimeClock } from '../../src/time-clock';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A clock at 9:30 with one number, for `testGivenAttributes`. A clock with no button of the test is
// disabled and read-only, so that each part shows its state.
const props = defineProps<GivenAttributesProps>();
const time = Temporal.PlainTime.from('09:30');
</script>

<template>
  <PartInShape
    :is="TimeClock.Root"
    v-bind="
      shapeOf(props, 'TimeClock.Root', {
        defaultValue: time,
        hourCycle: 12,
        disabled: tag !== 'button',
        readonly: tag !== 'button',
        onValueChange: onAct,
      })
    "
  >
    <PartInShape
      :is="TimeClock.ViewTrigger"
      v-bind="shapeOf(props, 'TimeClock.ViewTrigger', { view: 'minute' })"
    />
    <PartInShape
      :is="TimeClock.DayPeriod"
      v-bind="shapeOf(props, 'TimeClock.DayPeriod', { value: 'pm' })"
    />
    <TimeClock.Face>
      <PartInShape :is="TimeClock.Hand" v-bind="shapeOf(props, 'TimeClock.Hand')" />
      <PartInShape
        :is="TimeClock.Number"
        v-bind="shapeOf(props, 'TimeClock.Number', { number: { value: 9, inner: false } })"
      />
    </TimeClock.Face>
  </PartInShape>
</template>
