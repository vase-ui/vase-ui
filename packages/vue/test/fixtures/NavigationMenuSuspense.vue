<script setup lang="ts">
import { NavigationMenu } from '../../src/navigation-menu';
import { Toast } from '../../src/toast';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <div id="old" />
  <div id="current" />
  <NavigationMenu.Root default-value="one">
    <NavigationMenu.List>
      <NavigationMenu.Item value="one">
        <NavigationMenu.Trigger>One</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <Toast.Portal>
            <b id="target">Toast</b>
          </Toast.Portal>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <PendingBranch v-if="scene.pending">
      <NavigationMenu.Portal to="#old" />
    </PendingBranch>
    <NavigationMenu.Portal v-else to="#current">
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
</template>
