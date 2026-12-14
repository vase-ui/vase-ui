<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Popover.Root default-open>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup id="main">Text</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
    <PendingBranch v-if="scene.pending">
      <Popover.Portal keep-mounted />
    </PendingBranch>
  </Popover.Root>
</template>
