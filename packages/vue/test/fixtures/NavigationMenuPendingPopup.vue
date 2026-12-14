<script setup lang="ts">
import { NavigationMenu } from '../../src/navigation-menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <NavigationMenu.Root default-value="one">
    <NavigationMenu.List>
      <NavigationMenu.Item value="one">
        <NavigationMenu.Trigger>One</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <div id="inside" style="width: 200px; height: 80px">Details</div>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal disabled>
      <NavigationMenu.Positioner id="placed">
        <NavigationMenu.Popup><NavigationMenu.Viewport /></NavigationMenu.Popup>
        <PendingBranch v-if="scene.pending">
          <NavigationMenu.Popup />
        </PendingBranch>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
</template>
