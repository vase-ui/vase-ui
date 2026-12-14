<script setup lang="ts">
import { Tooltip } from '../../src/tooltip';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Tooltip.Root default-open>
    <Tooltip.Trigger>Details</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup><div id="inside">Details</div></Tooltip.Popup>
        <PendingBranch v-if="scene.pending">
          <Tooltip.Popup>Other</Tooltip.Popup>
        </PendingBranch>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
</template>
