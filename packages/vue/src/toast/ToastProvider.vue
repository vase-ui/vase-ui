<script setup lang="ts">
import { toRaw } from 'vue';
import { isRichLabel } from '../common/label';
import { visuallyHidden } from '../common/visuallyHidden';
import { hasContent } from './label';
import { useToastProvider } from './provider';
import type { ToastProviderProps } from './types';

const props = withDefaults(defineProps<ToastProviderProps>(), {
  timeout: 5000,
  limit: 3,
  toastManager: undefined,
});
defineSlots<{ default?(): unknown }>();

const { alertTarget, alerts } = useToastProvider(props);
</script>

<template>
  <slot />
  <Teleport v-if="alertTarget && alerts.length > 0" :to="alertTarget">
    <div
      v-for="{ key, toast } in alerts"
      :key="key"
      role="alert"
      aria-atomic="true"
      :style="visuallyHidden"
    >
      <div>
        <component :is="toRaw(toast.title)" v-if="isRichLabel(toast.title)" />
        <template v-else-if="hasContent(toast.title)">{{ toast.title }}</template>
      </div>
      <div>
        <component :is="toRaw(toast.description)" v-if="isRichLabel(toast.description)" />
        <template v-else-if="hasContent(toast.description)">{{ toast.description }}</template>
      </div>
    </div>
  </Teleport>
</template>
