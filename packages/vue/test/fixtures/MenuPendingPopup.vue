<script setup lang="ts">
import { Menu } from '../../src/menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; list: boolean }>();
</script>

<template>
  <Menu.Root default-open>
    <Menu.Trigger aria-label="Choose">Choose</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup id="live">
          <Menu.List v-if="list" id="list" />
          <PendingBranch v-if="list && scene.pending">
            <Menu.List id="discard" />
          </PendingBranch>
        </Menu.Popup>
        <PendingBranch v-if="!list && scene.pending">
          <Menu.Popup id="discard" />
        </PendingBranch>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
