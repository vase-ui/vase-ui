<script setup lang="ts">
import { Checkbox } from '../../src/checkbox';
import { CheckboxGroup } from '../../src/checkbox-group';
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An invalid Field with an Input, or with a group of one Checkbox for `Field.Item`, for
// `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Field.Root" v-bind="shapeOf(props, 'Field.Root', { invalid: true })">
    <CheckboxGroup v-if="part === 'Field.Item'">
      <PartInShape :is="Field.Item" v-bind="shapeOf(props, 'Field.Item')">
        <Field.Label>Red</Field.Label>
        <Checkbox value="red" />
      </PartInShape>
    </CheckboxGroup>
    <template v-else>
      <PartInShape :is="Field.Label" v-bind="shapeOf(props, 'Field.Label')" />
      <PartInShape :is="Input" v-bind="shapeOf(props, 'Input')" />
      <PartInShape :is="Field.Description" v-bind="shapeOf(props, 'Field.Description')" />
      <PartInShape :is="Field.Error" v-bind="shapeOf(props, 'Field.Error')" />
    </template>
  </PartInShape>
</template>
