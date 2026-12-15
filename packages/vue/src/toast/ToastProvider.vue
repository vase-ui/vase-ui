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

const { announcements, expire } = useToastProvider(props);
</script>

<template>
  <slot />
  <Teleport v-for="{ key, toast, target } in announcements" :key="key" :to="target">
    <ToastAnnouncement :toast @expire="expire(toast.id, key)" />
  </Teleport>
</template>
