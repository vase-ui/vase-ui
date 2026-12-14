<script setup lang="ts">
import { Tabs } from '../../src/tabs';
import PendingBranch from './PendingBranch.vue';

defineProps<{ gate: Promise<void>; scene: { value: string } }>();
</script>

<template>
  <Tabs.Root :model-value="scene.value">
    <PendingBranch :gate>
      <Tabs.List style="display: flex">
        <Tabs.Tab value="a">First</Tabs.Tab>
        <Tabs.Tab value="b">Second</Tabs.Tab>
      </Tabs.List>
    </PendingBranch>
  </Tabs.Root>
</template>
