<script setup lang="ts">
import { Menu } from '../../src/menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Menu.Root default-open modal>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <PendingBranch v-if="scene.pending">
        <Menu.Positioner>
          <Menu.Popup />
        </Menu.Positioner>
      </PendingBranch>
    </Menu.Portal>
  </Menu.Root>
</template>
