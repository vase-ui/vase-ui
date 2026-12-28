<script setup lang="ts">
import { TimePicker } from '../../src/time-picker';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A list and a column of a time picker with one item each, for `testGivenAttributes`. A picker with
// no button of the test is disabled and read-only, so that each part shows its state.
const props = defineProps<GivenAttributesProps>();
const noon = Temporal.PlainTime.from('12:00');
</script>

<template>
  <TimePicker.Root
    :disabled="tag !== 'button'"
    :readonly="tag !== 'button'"
    :hour-cycle="12"
    @value-change="onAct"
  >
    <PartInShape
      :is="TimePicker.List"
      v-if="part === 'TimePicker.List'"
      v-bind="shapeOf(props, 'TimePicker.List')"
    />
    <TimePicker.List v-else :min="noon" :max="noon">
      <template #item="{ time, index }">
        <PartInShape
          :is="TimePicker.Item"
          v-if="index === 0"
          v-bind="shapeOf(props, 'TimePicker.Item', { time })"
        />
      </template>
    </TimePicker.List>
    <PartInShape
      :is="TimePicker.Column"
      v-if="part === 'TimePicker.Column'"
      v-bind="shapeOf(props, 'TimePicker.Column', { unit: 'hour' })"
    />
    <TimePicker.Column v-else unit="hour">
      <template #item="{ value, index }">
        <PartInShape
          :is="TimePicker.ColumnItem"
          v-if="index === 0"
          v-bind="shapeOf(props, 'TimePicker.ColumnItem', { value })"
        />
      </template>
    </TimePicker.Column>
  </TimePicker.Root>
</template>
