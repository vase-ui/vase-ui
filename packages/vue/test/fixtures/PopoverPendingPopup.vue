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
        <Popover.Popup id="live">Visible</Popover.Popup>
        <PendingBranch v-if="scene.pending">
          <Popover.Popup id="discard">Other</Popover.Popup>
        </PendingBranch>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>
