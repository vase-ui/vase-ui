<script setup lang="ts">
import ToastAnnouncement from './ToastAnnouncement.vue';
import { useToastProvider } from './provider';
import type { ToastProviderProps } from './types';

const props = withDefaults(defineProps<ToastProviderProps>(), {
  timeout: 5000,
  limit: 3,
  toastManager: undefined,
});
defineSlots<{ default?(): unknown }>();

const { announcements, expire, copies } = useToastProvider(props);
</script>

<template>
  <slot />
  <Teleport v-for="{ priority, target, messages } in announcements" :key="priority" :to="target">
    <ToastAnnouncement
      v-for="{ key, toast } in messages"
      :key="key"
      :toast
      @expire="expire(toast.id, key)"
    />
  </Teleport>
  <Teleport v-if="copies && copies.toasts.length" :to="copies.target">
    <ToastAnnouncement v-for="toast in copies.toasts" :key="toast.id" :toast copy />
  </Teleport>
</template>
