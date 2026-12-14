<script setup lang="ts">
import { ScrollArea } from '../../src/scroll-area';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <ScrollArea.Root style="width: 100px; height: 100px">
    <ScrollArea.Viewport class="viewport" style="width: 100%; height: 100%">
      <div class="row" style="height: 10px" />
      <PendingBranch v-if="scene.pending">
        <ScrollArea.Content />
      </PendingBranch>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
</template>
