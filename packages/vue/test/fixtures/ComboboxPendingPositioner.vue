<script setup lang="ts">
import { Combobox } from '../../src/combobox';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Combobox.Root default-open>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <PendingBranch v-if="scene.pending">
        <Combobox.Positioner>
          <Combobox.Popup />
        </Combobox.Positioner>
      </PendingBranch>
    </Combobox.Portal>
  </Combobox.Root>
</template>
