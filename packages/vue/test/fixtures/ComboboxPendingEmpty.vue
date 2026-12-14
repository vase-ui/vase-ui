<script setup lang="ts">
import { Combobox } from '../../src/combobox';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Combobox.Root default-open :items="[]">
    <Combobox.Input />
    <PendingBranch v-if="scene.pending">
      <Combobox.Empty />
    </PendingBranch>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>
