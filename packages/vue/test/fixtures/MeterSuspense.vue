<script setup lang="ts">
import { Meter } from '../../src/meter';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Meter.Root :value="25">
    <PendingBranch v-if="scene.pending">
      <Meter.Label id="old">Score</Meter.Label>
    </PendingBranch>
  </Meter.Root>
</template>
