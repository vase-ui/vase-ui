<script setup lang="ts">
import { Select } from '../../src/select';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean; live?: boolean } }>();
</script>

<template>
  <Select.Root default-open :modal="!scene.live">
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner v-if="scene.live" :align-item-with-trigger="false">
        <Select.Popup>Visible</Select.Popup>
      </Select.Positioner>
      <PendingBranch v-if="scene.pending">
        <Select.Positioner>
          <Select.Popup />
        </Select.Positioner>
      </PendingBranch>
    </Select.Portal>
  </Select.Root>
</template>
