<script setup lang="ts">
import { PreviewCard } from '../../src/preview-card';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <PreviewCard.Root default-open>
    <PreviewCard.Trigger href="#link">Details</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup><div id="inside">Details</div></PreviewCard.Popup>
        <PendingBranch v-if="scene.pending">
          <PreviewCard.Popup>Other</PreviewCard.Popup>
        </PendingBranch>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
</template>
