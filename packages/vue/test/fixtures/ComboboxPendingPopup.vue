<script setup lang="ts">
import { Combobox } from '../../src/combobox';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; closed?: boolean }>();
</script>

<template>
  <Combobox.Root :default-open="!closed">
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup id="live"><button>Inside</button></Combobox.Popup>
        <PendingBranch v-if="scene.pending">
          <Combobox.Popup id="discard" :final-focus="false">Other</Combobox.Popup>
        </PendingBranch>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>
