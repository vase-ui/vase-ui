<script setup lang="ts">
import { shallowRef } from 'vue';
import { visuallyHidden } from '../common/visuallyHidden';
import ToastAnnouncement from './ToastAnnouncement.vue';
import { useToastProvider, useToastRegion } from './provider';
import type { ToastProviderProps } from './types';

const props = withDefaults(defineProps<ToastProviderProps>(), {
  timeout: 5000,
  limit: 3,
  toastManager: undefined,
});
defineSlots<{ default?(): unknown }>();

// NVDA needs the polite region before its first message. Alerts announce themselves.
const polite = shallowRef<HTMLElement | null>(null);
const { target, batches } = useToastProvider(props);
useToastRegion(polite, target);
</script>

<template>
  <slot />
  <Teleport v-if="target" :to="target">
    <div ref="polite" aria-live="polite" :style="visuallyHidden" />
  </Teleport>
  <template v-if="target && polite">
    <template v-for="[key, rows] in batches" :key="key">
      <Teleport v-for="{ id, high, text } in rows" :key="id" :to="high ? target : polite">
        <ToastAnnouncement :high :text @expire="batches.delete(key)" />
      </Teleport>
    </template>
  </template>
</template>
