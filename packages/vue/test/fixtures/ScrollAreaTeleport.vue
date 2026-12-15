<script setup lang="ts">
import { ScrollArea } from '../../src/scroll-area';

defineProps<{ container?: Element; scene?: { moved: boolean } }>();
</script>

<template>
  <Teleport v-if="container" :to="container" :disabled="scene && !scene.moved">
    <ScrollArea.Root />
  </Teleport>
  <ScrollArea.Root v-else />
</template>
