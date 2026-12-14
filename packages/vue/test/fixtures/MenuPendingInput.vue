<script setup lang="ts">
import { Menu } from '../../src/menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Menu.FilterProvider>
    <Menu.Root default-open>
      <Menu.Trigger>Open</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Search" />
            <PendingBranch v-if="scene.pending">
              <Menu.Input aria-label="Other" />
            </PendingBranch>
            <Menu.List><Menu.Item>Apple</Menu.Item></Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
</template>
