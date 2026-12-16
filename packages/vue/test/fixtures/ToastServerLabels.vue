<script setup lang="ts">
import { Toast } from '@vase-ui/vue/toast';

const manager = Toast.useToastManager();
manager.add({ id: 'upload', timeout: 0 });
</script>

<template>
  <Toast.Viewport aria-label="Notifications">
    <Toast.Root
      v-for="toast in manager.toasts.value"
      :key="toast.id"
      :toast="toast"
      :aria-labelledby="`${toast.id}-title`"
      :aria-describedby="`${toast.id}-description`"
    >
      <Toast.Title :id="`${toast.id}-title`">Upload complete</Toast.Title>
      <Toast.Description :id="`${toast.id}-description`">Report saved</Toast.Description>
    </Toast.Root>
  </Toast.Viewport>
</template>
