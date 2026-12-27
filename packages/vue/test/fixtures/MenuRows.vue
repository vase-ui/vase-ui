<script setup lang="ts">
import { shallowRef } from 'vue';
import { Menu } from '../../src/menu';

// A button, then a menu for each row. The item of a menu removes its row, with the trigger.
defineProps<{ trigger?: Record<string, unknown> }>();
const rows = shallowRef(['one', 'two']);
</script>

<template>
  <button data-testid="before">Before</button>
  <Menu.Root v-for="row in rows" :key="row">
    <Menu.Trigger :data-testid="`trigger-${row}`" v-bind="trigger">{{ row }}</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item data-key="delete" @click="rows = rows.filter((each) => each !== row)">
            Delete
          </Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
