<script setup lang="ts">
import { Accordion } from '../../src/accordion';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Accordion.Root :default-value="['a']">
    <Accordion.Item value="a">
      <PendingBranch v-if="scene.pending">
        <Accordion.Trigger id="old">More</Accordion.Trigger>
      </PendingBranch>
      <Accordion.Panel>Details</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
</template>
