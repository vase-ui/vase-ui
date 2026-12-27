<script setup lang="ts">
import type { PropType } from 'vue';

// Calls `call` in `setup`.
const props = defineProps({ call: { type: Function as PropType<() => void>, required: true } });
props.call();
</script>

<template>
  <i />
</template>
