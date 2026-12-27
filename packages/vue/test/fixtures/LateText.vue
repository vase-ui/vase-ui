<script setup lang="ts">
import { ref, type PropType } from 'vue';

// A click waits for `wait`, and then the text changes from "start" to "end".
const props = defineProps({
  wait: { type: Function as PropType<() => Promise<void>>, required: true },
});
const text = ref('start');
async function change() {
  await props.wait();
  text.value = 'end';
}
</script>

<template>
  <button type="button" @click="change">{{ text }}</button>
</template>
