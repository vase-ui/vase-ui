<script setup lang="ts">
import { onMounted, toRaw } from 'vue';
import { isRichLabel } from '../common/label';
import { useTimeout } from '../common/useTimeout';
import { visuallyHidden } from '../common/visuallyHidden';
import { hasContent } from './label';
import type { ToastObject } from './types';

const props = defineProps<{ toast: ToastObject; copy?: boolean }>();
const emit = defineEmits<{ expire: [] }>();
const timer = useTimeout();
// Browsers give no event when a screen reader takes the text. Leave one second for it to do so.
onMounted(() => {
  if (!props.copy) timer.start(1000, () => emit('expire'));
});
</script>

<template>
  <div
    :aria-live="copy ? 'off' : undefined"
    :role="!copy && toast.priority === 'high' ? 'alert' : undefined"
    :aria-atomic="copy ? undefined : 'true'"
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
</template>
