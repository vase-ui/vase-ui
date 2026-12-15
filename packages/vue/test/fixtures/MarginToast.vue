<script setup lang="ts">
import { Toast } from '@vase-ui/vue/toast';

defineProps<{ popup: Record<string, string> }>();
const { toasts } = Toast.useToastManager();
</script>

<template>
  <Toast.Portal>
    <Toast.Viewport>
      <Toast.Positioner
        v-for="toast in toasts"
        :key="toast.id"
        :toast="toast"
        :data-testid="toast.id"
      >
        <Toast.Root :toast="toast" v-bind="popup">
          <Toast.Description />
        </Toast.Root>
      </Toast.Positioner>
    </Toast.Viewport>
  </Toast.Portal>
</template>
