<script setup lang="ts">
import { ScrollArea } from '../../src/scroll-area';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <ScrollArea.Root class="area" style="width: 100px; height: 100px">
    <ScrollArea.Viewport style="width: 100%; height: 100%">
      <div class="row" style="height: 200px; width: 200px" />
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar style="width: 10px; height: 100px" keep-mounted>
      <ScrollArea.Thumb class="thumb" />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" style="height: 10px" keep-mounted>
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <PendingBranch v-if="scene.pending">
      <ScrollArea.Viewport />
      <ScrollArea.Scrollbar keep-mounted>
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
      <ScrollArea.Corner />
    </PendingBranch>
  </ScrollArea.Root>
</template>
