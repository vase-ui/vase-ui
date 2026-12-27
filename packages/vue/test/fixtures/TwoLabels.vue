<script setup lang="ts">
import type { PropType } from 'vue';
import { Field } from '../../src/field';
import { Fieldset } from '../../src/fieldset';
import { Meter } from '../../src/meter';
import { Progress } from '../../src/progress';
import { Select } from '../../src/select';
import { Slider } from '../../src/slider';
import PartWithElementId from './PartWithElementId.vue';

// Two labels of `family`. `scene` gives the id of the first one, and the second one has the id
// `second`. The part that names a label has `data-names`.
defineProps({
  family: { type: String, required: true },
  scene: { type: Object as PropType<{ id?: string | null }>, required: true },
});
</script>

<template>
  <Field.Root v-if="family === 'field'">
    <PartWithElementId :part="Field.Label" name="label" :scene="scene" />
    <Field.Label id="second" as="span">Second</Field.Label>
    <Select.Root>
      <Select.Trigger data-names><Select.Value /></Select.Trigger>
    </Select.Root>
  </Field.Root>
  <Fieldset.Root v-else-if="family === 'fieldset'" data-names>
    <PartWithElementId :part="Fieldset.Legend" name="label" :scene="scene" />
    <Fieldset.Legend id="second">Second</Fieldset.Legend>
  </Fieldset.Root>
  <Meter.Root v-else-if="family === 'meter'" :value="30" data-names>
    <PartWithElementId :part="Meter.Label" name="label" :scene="scene" />
    <Meter.Label id="second">Second</Meter.Label>
  </Meter.Root>
  <Progress.Root v-else-if="family === 'progress'" :value="30" data-names>
    <PartWithElementId :part="Progress.Label" name="label" :scene="scene" />
    <Progress.Label id="second">Second</Progress.Label>
  </Progress.Root>
  <Select.Root v-else-if="family === 'select'">
    <PartWithElementId :part="Select.Label" name="label" :scene="scene" />
    <Select.Label id="second">Second</Select.Label>
    <Select.Trigger data-names><Select.Value /></Select.Trigger>
  </Select.Root>
  <Slider.Root v-else-if="family === 'slider'" data-names>
    <PartWithElementId :part="Slider.Label" name="label" :scene="scene" />
    <Slider.Label id="second">Second</Slider.Label>
  </Slider.Root>
</template>
