<script setup lang="ts">
import { Toast } from '../../src/toast';
import PendingBranch from './PendingBranch.vue';

const props = defineProps<{ scene: { pending: boolean }; onRemove: () => void }>();
const { add, close, toasts } = Toast.useToastManager();
add({ id: 'visible', timeout: 0, title: 'Title', description: 'Text' });
add({ id: 'other', timeout: 0, onRemove: props.onRemove });
</script>

<template>
  <button @click="close('other')">Close</button>
  <Toast.Viewport aria-label="Notifications">
    <template v-for="toast in toasts" :key="toast.id">
      <Toast.Root v-if="toast.id === 'visible'" :toast>
        <PendingBranch v-if="scene.pending">
          <Toast.Title id="title" />
          <Toast.Description id="text" />
        </PendingBranch>
      </Toast.Root>
      <PendingBranch v-else-if="scene.pending">
        <Toast.Root :toast />
      </PendingBranch>
    </template>
  </Toast.Viewport>
</template>
