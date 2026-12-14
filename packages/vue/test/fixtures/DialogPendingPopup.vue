<script setup lang="ts">
import { Dialog } from '../../src/dialog';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Dialog.Root default-open>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup id="live">Visible</Dialog.Popup>
      <PendingBranch v-if="scene.pending">
        <Dialog.Popup id="discard">Other</Dialog.Popup>
      </PendingBranch>
    </Dialog.Portal>
  </Dialog.Root>
</template>
