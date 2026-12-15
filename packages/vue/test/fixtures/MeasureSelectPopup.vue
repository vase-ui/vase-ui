<script setup lang="ts">
import { onMounted, shallowRef } from 'vue';

const props = defineProps<{ open: boolean; hidden?: boolean; oneUpdateLater?: boolean }>();
const mounted = shallowRef(!props.oneUpdateLater);
onMounted(() => (mounted.value = true));
</script>

<template>
  <div v-show="open && mounted" :class="{ flex: !hidden }" :hidden="hidden && !open" />
</template>

<style scoped>
.flex {
  display: flex;
}
</style>
