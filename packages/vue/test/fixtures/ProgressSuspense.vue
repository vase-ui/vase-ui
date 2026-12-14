<script setup lang="ts">
import { Progress } from '../../src/progress';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Progress.Root :value="25">
    <PendingBranch v-if="scene.pending">
      <Progress.Label id="old">Score</Progress.Label>
    </PendingBranch>
  </Progress.Root>
</template>
