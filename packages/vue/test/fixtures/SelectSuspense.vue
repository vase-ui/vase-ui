<script setup lang="ts">
import { Select } from '../../src/select';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Select.Root default-open>
    <Select.Trigger aria-label="Choose">Choose</Select.Trigger>
    <Select.Portal>
      <Select.Positioner :align-item-with-trigger="false">
        <Select.Popup>
          <Select.List>
            <Select.Group>
              <PendingBranch v-if="scene.pending">
                <Select.Label id="old">Old</Select.Label>
                <Select.GroupLabel id="group">Fruit</Select.GroupLabel>
                <Select.ScrollDownArrow />
                <Select.Trigger aria-label="Old" />
              </PendingBranch>
              <Select.Item value="apple">Apple</Select.Item>
            </Select.Group>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
</template>
