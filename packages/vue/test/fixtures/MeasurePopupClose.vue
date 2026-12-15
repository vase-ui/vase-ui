<script setup lang="ts">
import MeasurePopupTarget from './MeasurePopupTarget.vue';

defineProps<{ scene: { open: boolean; target: string }; record: (entry: string) => void }>();
</script>

<template>
  <MeasurePopupTarget :scene :target="scene.target" :record />
</template>
