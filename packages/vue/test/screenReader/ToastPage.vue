<script setup lang="ts">
import { Toast } from '../../src/toast';

const { add, update, toasts } = Toast.useToastManager();
const priority = new URLSearchParams(location.search).get('priority') === 'high' ? 'high' : 'low';

function notify() {
  add({ id: 'file', priority, timeout: 0, title: 'Upload failed', description: 'Disk full' });
}

function change() {
  update('file', { title: 'Transfer complete', description: 'Document saved' });
}
</script>

<template>
  <h1>File status</h1>
  <button type="button" @click="notify">Add notification</button>
  <Toast.Viewport aria-label="Notifications">
    <Toast.Root v-for="toast in toasts" :key="toast.id" :toast="toast">
      <Toast.Title />
      <Toast.Description />
      <Toast.Action>Retry</Toast.Action>
      <Toast.Close>Dismiss</Toast.Close>
    </Toast.Root>
  </Toast.Viewport>
  <button type="button" @click="change">Change message</button>
</template>
