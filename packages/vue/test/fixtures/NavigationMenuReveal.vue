<script setup lang="ts">
import { NavigationMenu } from '../../src/navigation-menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ gate: Promise<void>; scene: { value: string } }>();
</script>

<template>
  <NavigationMenu.Root :model-value="scene.value">
    <PendingBranch :gate>
      <NavigationMenu.List style="display: flex">
        <NavigationMenu.Item v-for="item in ['a', 'b']" :key="item" :value="item">
          <NavigationMenu.Trigger>{{ item }}</NavigationMenu.Trigger>
          <NavigationMenu.Content :id="item">{{ item }}</NavigationMenu.Content>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </PendingBranch>
    <NavigationMenu.Viewport />
  </NavigationMenu.Root>
</template>
