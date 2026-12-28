<script setup lang="ts">
import type { Component } from 'vue';
import { Form } from '../../src/form';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Form, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Form as Component" v-bind="shapeOf(props, 'Form')" />
</template>
