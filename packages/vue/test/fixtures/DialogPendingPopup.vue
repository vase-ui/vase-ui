<script setup lang="ts">
import { Dialog } from '../../src/dialog';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; closed?: boolean }>();
</script>

<template>
  <Dialog.Root :default-open="!closed">
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup id="live"><button>Inside</button></Dialog.Popup>
      <PendingBranch v-if="scene.pending">
        <Dialog.Popup id="discard" :final-focus="false">Other</Dialog.Popup>
      </PendingBranch>
    </Dialog.Portal>
  </Dialog.Root>
</template>
