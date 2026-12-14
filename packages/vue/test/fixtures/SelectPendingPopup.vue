<script setup lang="ts">
import { Select } from '../../src/select';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; closed?: boolean; inline?: boolean; list?: boolean }>();
</script>

<template>
  <Select.Root :default-open="!closed" :modal="!inline">
    <Select.Trigger aria-label="Choose">Choose</Select.Trigger>
    <Select.Portal :disabled="inline">
      <Select.Positioner :align-item-with-trigger="false">
        <Select.Popup id="live">
          <Select.List v-if="list" id="list" />
          <template v-else>
            <div id="inside">Header</div>
            <Select.Item value="a">Alpha</Select.Item>
          </template>
          <PendingBranch v-if="list && scene.pending">
            <Select.List id="discard" />
          </PendingBranch>
        </Select.Popup>
        <PendingBranch v-if="!list && scene.pending">
          <Select.Popup id="discard" :final-focus="false" />
        </PendingBranch>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
</template>
