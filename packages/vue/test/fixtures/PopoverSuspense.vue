<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Popover.Root default-open modal>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <PendingBranch v-if="scene.pending">
            <Popover.Title id="title">Details</Popover.Title>
            <Popover.Description id="hint">Hint</Popover.Description>
            <Popover.Close>Close</Popover.Close>
          </PendingBranch>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>
