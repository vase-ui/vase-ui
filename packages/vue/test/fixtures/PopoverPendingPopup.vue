<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; closed?: boolean }>();
</script>

<template>
  <Popover.Root :default-open="!closed">
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup id="live"><button>Inside</button></Popover.Popup>
        <PendingBranch v-if="scene.pending">
          <Popover.Popup id="discard" :final-focus="false">Other</Popover.Popup>
        </PendingBranch>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>
