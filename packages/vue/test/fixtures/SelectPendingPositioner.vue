<script setup lang="ts">
import { Select } from '../../src/select';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Select.Root default-open>
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <PendingBranch v-if="scene.pending">
        <Select.Positioner>
          <Select.Popup />
        </Select.Positioner>
      </PendingBranch>
    </Select.Portal>
  </Select.Root>
</template>
