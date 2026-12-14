<script setup lang="ts">
import { Fieldset } from '../../src/fieldset';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Fieldset.Root>
    <PendingBranch v-if="scene.pending">
      <Fieldset.Legend id="old">Score</Fieldset.Legend>
    </PendingBranch>
  </Fieldset.Root>
</template>
