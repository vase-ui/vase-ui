<script setup lang="ts">
import { Combobox } from '../../src/combobox';
import BoldLabel from './BoldLabel.vue';
import SelectOne from './SelectOne.vue';

defineProps<{ selected: boolean }>();
const items = [{ value: 'bold', label: BoldLabel }];
</script>

<template>
  <Combobox.Root :items="items" :default-value="selected ? items[0] : null">
    <Combobox.Trigger><Combobox.Value :placeholder="SelectOne" /></Combobox.Trigger>
  </Combobox.Root>
</template>
