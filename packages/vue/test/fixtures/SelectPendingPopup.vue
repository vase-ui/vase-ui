<script setup lang="ts">
import { Select } from '../../src/select';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; list: boolean }>();
</script>

<template>
  <Select.Root default-open>
    <Select.Trigger aria-label="Choose">Choose</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup id="live">
          <Select.List v-if="list" id="list" />
          <PendingBranch v-if="list && scene.pending">
            <Select.List id="discard" />
          </PendingBranch>
        </Select.Popup>
        <PendingBranch v-if="!list && scene.pending">
          <Select.Popup id="discard" />
        </PendingBranch>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
</template>
