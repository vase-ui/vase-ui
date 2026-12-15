<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { injectKeyboard } from '../../src/drawer/keyboard';

const props = defineProps<{ focus: boolean }>();
const keyboard = injectKeyboard();
const input = useTemplateRef('input');
onMounted(() => {
  if (props.focus) input.value?.focus();
});
</script>

<template>
  <input v-if="focus" ref="input" data-testid="input" type="text" />
  <input
    v-else
    data-testid="input"
    type="text"
    @touchstart="keyboard?.onTouchstart"
    @touchend="keyboard?.onTouchend"
  />
</template>
