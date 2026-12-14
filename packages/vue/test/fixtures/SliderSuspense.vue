<script setup lang="ts">
import { Slider } from '../../src/slider';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Slider.Root :default-value="25">
    <PendingBranch v-if="scene.pending">
      <Slider.Label id="old">Volume</Slider.Label>
      <Slider.Thumb />
    </PendingBranch>
    <Slider.Control v-else>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
</template>
