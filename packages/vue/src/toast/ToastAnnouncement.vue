<script setup lang="ts">
import { onMounted } from 'vue';
import { useTimeout } from '../common/useTimeout';
import { visuallyHidden } from '../common/visuallyHidden';

defineProps<{ high: boolean; text: string }>();
const emit = defineEmits<{ expire: [] }>();
const timer = useTimeout();
// Browsers give no event when a screen reader takes the text. Leave one second for it to do so.
onMounted(() => timer.start(1000, () => emit('expire')));
</script>

<template>
  <div
    :role="high ? 'alert' : 'status'"
    :aria-live="high ? undefined : 'polite'"
    aria-atomic="true"
    :style="visuallyHidden"
  >
    {{ text }}
  </div>
</template>
