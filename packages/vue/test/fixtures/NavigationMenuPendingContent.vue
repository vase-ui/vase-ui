<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { NavigationMenu } from '../../src/navigation-menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
const mounted = ref(false);
onMounted(() => nextTick(() => (mounted.value = true)));
</script>

<template>
  <NavigationMenu.Root model-value="one">
    <NavigationMenu.List>
      <NavigationMenu.Item value="one">
        <NavigationMenu.Trigger>One</NavigationMenu.Trigger>
        <NavigationMenu.Content id="current">Visible</NavigationMenu.Content>
        <PendingBranch v-if="mounted && scene.pending">
          <NavigationMenu.Content id="old" keep-mounted>Text</NavigationMenu.Content>
        </PendingBranch>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Viewport />
  </NavigationMenu.Root>
</template>
