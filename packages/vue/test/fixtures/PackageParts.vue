<script setup lang="ts">
import MultiPartItem from '../package-check/src/multi-part/item/MultiPartItem.vue';
import SinglePart from '../package-check/src/single-part/SinglePart.vue';

defineProps<{ onSelect?: (event: MouseEvent) => void }>();
</script>

<template>
  <MultiPartItem v-if="onSelect" @select="onSelect">item</MultiPartItem>
  <SinglePart v-else orientation="vertical">text</SinglePart>
</template>
