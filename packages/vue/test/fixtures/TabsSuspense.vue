<script setup lang="ts">
import { Tabs } from '../../src/tabs';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Tabs.Root model-value="a">
    <Tabs.List>
      <Tabs.Tab value="a">One</Tabs.Tab>
    </Tabs.List>
    <PendingBranch v-if="scene.pending">
      <Tabs.Panel id="old" value="a" />
    </PendingBranch>
  </Tabs.Root>
</template>
