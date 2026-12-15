<script setup lang="ts">
import { Toast } from '../../src/toast';

defineProps<{ descriptionText?: string }>();
const manager = Toast.useToastManager();
defineExpose({ manager });
</script>

<template>
  <div>
    <Toast.Viewport data-testid="viewport" aria-label="Notifications">
      <!-- eslint-disable-next-line vue/valid-v-for -- This test requires Vue to reuse a root without a key. -->
      <Toast.Root v-for="toast in manager.toasts.value" :toast :data-id="toast.id">
        <Toast.Title />
        <Teleport v-if="descriptionText" to="body">
          <Toast.Description>{{ descriptionText }}</Toast.Description>
        </Teleport>
      </Toast.Root>
    </Toast.Viewport>
  </div>
</template>
