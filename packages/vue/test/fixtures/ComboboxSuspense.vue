<script setup lang="ts">
import { Combobox } from '../../src/combobox';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Combobox.Root default-open :items="[]">
    <Combobox.Trigger aria-label="Choose">Choose</Combobox.Trigger>
    <Combobox.List id="list">
      <Combobox.Group>
        <PendingBranch v-if="scene.pending">
          <Combobox.GroupLabel id="group">Fruit</Combobox.GroupLabel>
        </PendingBranch>
      </Combobox.Group>
    </Combobox.List>
    <PendingBranch v-if="scene.pending">
      <Combobox.Label id="old">Old</Combobox.Label>
      <Combobox.Trigger aria-label="Old" />
      <Combobox.Input aria-label="Type" />
    </PendingBranch>
  </Combobox.Root>
</template>
