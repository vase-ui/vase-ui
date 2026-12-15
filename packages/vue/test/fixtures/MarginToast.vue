<script setup lang="ts">
import { nextTick, onMounted } from 'vue';
import { Toast } from '@vase-ui/vue/toast';

const props = defineProps<{ popup: Record<string, string>; anchor: HTMLElement }>();
const { toasts, add } = Toast.useToastManager();
onMounted(async () => {
  await nextTick();
  add({
    description: 'Copied',
    timeout: 0,
    positionerProps: { anchor: props.anchor, side: 'bottom', align: 'center', sideOffset: 8 },
  });
});
</script>

<template>
  <Toast.Portal>
    <Toast.Viewport>
      <Toast.Positioner
        v-for="toast in toasts"
        :key="toast.id"
        :toast="toast"
        data-testid="positioner"
      >
        <Toast.Root :toast="toast" v-bind="popup">
          <Toast.Description />
        </Toast.Root>
      </Toast.Positioner>
    </Toast.Viewport>
  </Toast.Portal>
</template>
