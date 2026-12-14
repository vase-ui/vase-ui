<script setup lang="ts">
import { Collapsible } from '../../src/collapsible';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Collapsible.Root default-open>
    <Collapsible.Trigger>More</Collapsible.Trigger>
    <PendingBranch v-if="scene.pending">
      <Collapsible.Panel id="old">Details</Collapsible.Panel>
    </PendingBranch>
  </Collapsible.Root>
</template>
