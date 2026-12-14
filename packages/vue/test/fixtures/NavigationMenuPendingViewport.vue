<script setup lang="ts">
import { NavigationMenu } from '../../src/navigation-menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean; live?: boolean } }>();
</script>

<template>
  <NavigationMenu.Root model-value="one">
    <NavigationMenu.List>
      <NavigationMenu.Item value="one">
        <NavigationMenu.Trigger>One</NavigationMenu.Trigger>
        <NavigationMenu.Content id="first">Text</NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Viewport v-if="scene.live" id="viewport" />
    <PendingBranch v-if="scene.pending">
      <NavigationMenu.Viewport />
    </PendingBranch>
  </NavigationMenu.Root>
</template>
