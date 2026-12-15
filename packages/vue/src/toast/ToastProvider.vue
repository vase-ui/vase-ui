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

const { target, batches } = useToastProvider(props);
</script>

<template>
  <slot />
  <Teleport v-if="target" :to="target">
    <template v-for="[key, rows] in batches" :key="key">
      <ToastAnnouncement
        v-for="{ id, high, text } in rows"
        :key="id"
        :high
        :text
        @expire="batches.delete(key)"
      />
    </template>
  </Teleport>
</template>
