<script setup lang="ts">
import { Dialog } from '../../src/dialog';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Dialog.Root default-open>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup>
        <PendingBranch v-if="scene.pending">
          <Dialog.Title id="title">Details</Dialog.Title>
          <Dialog.Description id="hint">Hint</Dialog.Description>
        </PendingBranch>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
</template>
