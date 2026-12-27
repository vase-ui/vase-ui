<script setup lang="ts">
import { nextTick, shallowRef, type PropType } from 'vue';
import { afterRender } from '../../src/common/afterRender';

const props = defineProps({
  log: { type: Object as PropType<{ add(entry: string): void }>, required: true },
});
const text = shallowRef('');

function onInput(event: Event) {
  const input = event.target as HTMLInputElement;
  void nextTick(() => props.log.add(`nextTick: ${input.value}`));
  void afterRender(() => props.log.add(`afterRender: ${input.value}`));
  text.value = input.value.toUpperCase();
}
</script>

<template>
  <input :value="text" aria-label="Text" @input="onInput" />
</template>
