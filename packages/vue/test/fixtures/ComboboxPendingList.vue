<script setup lang="ts">
import { Combobox } from '../../src/combobox';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Combobox.Root inline>
    <Combobox.Input />
    <Combobox.List id="current" />
    <PendingBranch v-if="scene.pending">
      <Combobox.List id="old" />
    </PendingBranch>
  </Combobox.Root>
</template>
