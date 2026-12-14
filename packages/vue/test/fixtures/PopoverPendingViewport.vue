<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Popover.Root default-open>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner id="placed">
        <Popover.Popup style="width: 120px; height: 80px">
          <Popover.Viewport>Visible</Popover.Viewport>
          <PendingBranch v-if="scene.pending">
            <Popover.Viewport>Old</Popover.Viewport>
          </PendingBranch>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>
