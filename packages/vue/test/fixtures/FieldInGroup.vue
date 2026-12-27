<script setup lang="ts">
import type { PropType } from 'vue';
import { Checkbox } from '../../src/checkbox';
import { CheckboxGroup } from '../../src/checkbox-group';
import { Field } from '../../src/field';
import { Radio } from '../../src/radio';
import { RadioGroup } from '../../src/radio-group';

// A field with an error between a group and its control.
defineProps({
  control: { type: String as PropType<'checkbox' | 'radio'>, required: true },
  group: Object as PropType<Record<string, unknown>>,
});
</script>

<template>
  <CheckboxGroup v-if="control === 'checkbox'" v-bind="group">
    <Field.Root class="field" invalid><Checkbox value="a" /></Field.Root>
  </CheckboxGroup>
  <RadioGroup v-else v-bind="group">
    <Field.Root class="field" invalid><Radio value="a" /></Field.Root>
  </RadioGroup>
</template>
