<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean; keep?: boolean; inline?: boolean } }>();
</script>

<template>
  <Popover.Root :default-open="!scene.keep">
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal :keep-mounted="scene.keep">
      <Popover.Positioner>
        <Popover.Popup id="main"><input /></Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
    <PendingBranch v-if="scene.pending">
      <Popover.Portal :disabled="scene.inline" :keep-mounted="!scene.keep" />
    </PendingBranch>
  </Popover.Root>
</template>
