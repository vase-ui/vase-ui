<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Popover.Root default-open modal>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <PendingBranch v-if="scene.pending">
        <Popover.Positioner>
          <Popover.Popup />
        </Popover.Positioner>
      </PendingBranch>
    </Popover.Portal>
  </Popover.Root>
</template>
