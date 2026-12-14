<script setup lang="ts">
import { Combobox } from '../../src/combobox';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Combobox.Root default-open>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup id="live">Visible</Combobox.Popup>
        <PendingBranch v-if="scene.pending">
          <Combobox.Popup id="discard">Other</Combobox.Popup>
        </PendingBranch>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>
