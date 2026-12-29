<script setup lang="ts">
import { OTPField } from '../../src/otp-field';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An OTPField with one slot, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="OTPField.Root" v-bind="shapeOf(props, 'OTPField.Root', { length: 1 })">
    <PartInShape :is="OTPField.Input" v-bind="shapeOf(props, 'OTPField.Input')" />
  </PartInShape>
</template>
