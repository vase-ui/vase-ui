<script setup lang="ts">
import { Select } from '../../src/select';
import AppleLabel from './AppleLabel.vue';
import PickOne from './PickOne.vue';

defineProps<{ value?: string }>();
</script>

<template>
  <Select.Root :items="{ apple: AppleLabel }" :default-value="value">
    <Select.Trigger><Select.Value :placeholder="PickOne" /></Select.Trigger>
  </Select.Root>
</template>
