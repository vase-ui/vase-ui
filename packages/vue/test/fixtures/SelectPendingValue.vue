<script setup lang="ts">
import { Select } from '../../src/select';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <div style="padding: 40px">
    <Select.Root default-value="a">
      <Select.Trigger
        style="text-align: left; padding-left: 40px; width: 140px; box-sizing: border-box"
      >
        <Select.Value id="value" />
      </Select.Trigger>
      <PendingBranch v-if="scene.pending">
        <Select.Value />
      </PendingBranch>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup style="width: 140px">
            <Select.Item value="a" style="padding-left: 10px">
              <Select.ItemText id="text">Alpha</Select.ItemText>
            </Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
</template>
