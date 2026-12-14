<script setup lang="ts">
import { Drawer } from '../../src/drawer';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Drawer.Root default-open>
    <PendingBranch v-if="scene.pending">
      <Drawer.SwipeArea id="old" />
    </PendingBranch>
    <Drawer.Trigger>Open</Drawer.Trigger>
  </Drawer.Root>
</template>
