<script setup lang="ts">
import { DateField } from '../../src/date-field';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A date field with one literal, for `testGivenAttributes`. Without the button of the test, it is
// disabled and read-only, so that each part shows its state.
const props = defineProps<GivenAttributesProps>();
const date = Temporal.PlainDate.from('2027-03-14');
</script>

<template>
  <DateField.Root
    :default-value="date"
    :disabled="tag !== 'button'"
    :readonly="tag !== 'button'"
    required
  >
    <PartInShape
      :is="DateField.Input"
      v-if="part === 'DateField.Input'"
      v-bind="shapeOf(props, 'DateField.Input')"
    />
    <DateField.Input v-else>
      <template #segment="{ segment, index }">
        <PartInShape
          :is="DateField.Literal"
          v-if="index === 1"
          v-bind="shapeOf(props, 'DateField.Literal', { segment })"
        />
      </template>
    </DateField.Input>
    <PartInShape :is="DateField.Clear" v-bind="shapeOf(props, 'DateField.Clear')" />
  </DateField.Root>
</template>
