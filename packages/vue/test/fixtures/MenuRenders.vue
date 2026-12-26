<script setup lang="ts">
import type { PropType } from 'vue';
import { Menu } from '../../src/menu';

defineProps({
  count: { type: Function as PropType<(part: string, state?: object) => string>, required: true },
  items: { type: Number, default: 5 },
  /** The content of the popup shows `state.open`. */
  readsOpen: Boolean,
  portal: Object as PropType<Record<string, unknown>>,
});
</script>

<template>
  <Menu.Root>
    <Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
    <Menu.Portal v-bind="portal">
      {{ count('portal') }}
      <Menu.Positioner v-slot="{ state }" data-testid="positioner">
        {{ count('positioner', state) }}
        <Menu.Popup v-slot="{ state: popupState }">
          <output v-if="readsOpen">{{ popupState.open }}</output>
          <Menu.Item v-for="item in items" :key="item" v-slot="{ state: itemState }">
            {{ count(`Item ${item}`, itemState) }}Item {{ item }}
          </Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
