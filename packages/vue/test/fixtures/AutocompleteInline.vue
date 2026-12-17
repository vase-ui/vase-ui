<script setup lang="ts">
import type { PropType } from 'vue';
import { Autocomplete } from '../../src/autocomplete';

// An autocomplete with its list in place. Each item is an object with a label.
defineProps({
  root: Object as PropType<Record<string, unknown>>,
  items: { type: Array as PropType<{ label: string }[]>, required: true },
});
</script>

<template>
  <Autocomplete.Root inline :items="items" v-bind="root">
    <Autocomplete.Input data-testid="input" aria-label="Tag" />
    <Autocomplete.List data-testid="list">
      <template #item="{ item }">
        <Autocomplete.Item :value="item" :data-testid="`item-${item.label}`">
          {{ item.label }}
        </Autocomplete.Item>
      </template>
    </Autocomplete.List>
  </Autocomplete.Root>
</template>
