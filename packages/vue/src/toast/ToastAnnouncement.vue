<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { useTimeout } from '../common/useTimeout';
import { visuallyHidden } from '../common/visuallyHidden';
import { useToastRegion } from './provider';

defineProps<{ high: boolean; text: string }>();
const emit = defineEmits<{ expire: [] }>();
useToastRegion(useTemplateRef<HTMLElement>('region'));
const timer = useTimeout();
// Browsers give no event when a screen reader takes the text. Leave one second for it to do so.
onMounted(() => timer.start(1000, () => emit('expire')));
</script>

<template>
  <div
    ref="region"
    :role="high ? 'alert' : 'status'"
    :aria-live="high ? undefined : 'polite'"
    aria-atomic="true"
    :style="visuallyHidden"
  >
    {{ text }}
  </div>
</template>
