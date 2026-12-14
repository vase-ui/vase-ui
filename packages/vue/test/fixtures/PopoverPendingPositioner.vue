<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean; live?: boolean; replacement?: boolean } }>();
</script>

<template>
  <Popover.Root default-open modal>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner v-if="scene.live" id="placed">
        <Popover.Popup>Visible</Popover.Popup>
      </Popover.Positioner>
      <Popover.Positioner v-if="scene.replacement" id="replacement">
        <Popover.Popup>Replacement</Popover.Popup>
      </Popover.Positioner>
      <PendingBranch v-if="scene.pending">
        <Popover.Positioner>
          <Popover.Popup />
        </Popover.Positioner>
      </PendingBranch>
    </Popover.Portal>
  </Popover.Root>
</template>
