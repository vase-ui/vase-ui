<script setup lang="ts">
import { computed, toRaw } from 'vue';
import { Combobox } from '../../src/combobox';

// The items of the filtered items from `from` to `to`, with their place in `index` when `indexed`.
// With `plain`, the value of an item is the plain object of its reactive proxy.
const props = defineProps<{ from: number; to: number; indexed: boolean; plain: boolean }>();
const filtered = Combobox.useFilteredItems<string>();
const shown = computed(() =>
  filtered.value
    .slice(props.from, props.to)
    .map((item, offset) => ({ item, index: props.from + offset })),
);
</script>

<template>
  <Combobox.Item
    v-for="{ item, index } in shown"
    :key="item"
    :value="plain ? toRaw(item) : item"
    :index="indexed ? index : undefined"
    :data-testid="`item-${item}`"
  >
    {{ item }}
  </Combobox.Item>
</template>
