<script setup lang="ts">
import { NavigationMenu } from '@vase-ui/vue/navigation-menu';

defineProps<{ scene: { active: string } }>();
</script>

<template>
  <NavigationMenu.Root :model-value="scene.active">
    <NavigationMenu.List>
      <NavigationMenu.Item v-for="value in ['one', 'two']" :key="value" :value="value">
        <NavigationMenu.Trigger>{{ value }}</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <div :style="{ width: value === 'one' ? '120px' : '180px', height: '40px' }" />
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner data-testid="positioner">
        <NavigationMenu.Popup data-testid="popup" style="width: var(--popup-width)">
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
</template>
