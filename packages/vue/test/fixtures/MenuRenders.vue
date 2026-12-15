<script setup lang="ts">
import type { PropType } from 'vue';
import { Menu } from '../../src/menu';

defineProps({
  count: { type: Function as PropType<(part: string, state?: object) => string>, required: true },
});
const ITEMS = ['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5'];
</script>

<template>
  <Menu.Root>
    <Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
    <Menu.Portal>
      {{ count('portal') }}
      <Menu.Positioner v-slot="{ state }" data-testid="positioner">
        {{ count('positioner', state) }}
        <Menu.Popup>
          <Menu.Item v-for="item in ITEMS" :key="item" v-slot="{ state: itemState }">
            {{ count(item, itemState) }}{{ item }}
          </Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
