<script setup lang="ts">
import { Toast, type ToastManager } from '../../src/toast';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; manager: ToastManager }>();
</script>

<template>
  <Toast.Provider :toast-manager="manager">
    <Toast.Viewport aria-label="Notifications" />
    <PendingBranch v-if="scene.pending">
      <Toast.Viewport aria-label="Old" />
    </PendingBranch>
  </Toast.Provider>
</template>
