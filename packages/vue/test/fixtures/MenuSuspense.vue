<script setup lang="ts">
import { Menu } from '../../src/menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Menu.FilterProvider>
    <Menu.Root default-open>
      <Menu.Trigger>Options</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Search" />
            <Menu.List>
              <Menu.Group>
                <PendingBranch v-if="scene.pending">
                  <Menu.Item>One</Menu.Item>
                </PendingBranch>
              </Menu.Group>
            </Menu.List>
            <Menu.Empty>None</Menu.Empty>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
</template>
