<script setup lang="ts">
import { Menu } from '../../src/menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Menu.Root default-open>
    <Menu.Trigger>File</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot open>
            <PendingBranch v-if="scene.pending">
              <Menu.SubmenuTrigger id="old">Old</Menu.SubmenuTrigger>
            </PendingBranch>
            <Menu.SubmenuTrigger v-else id="current">New</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup id="sub">
                  <Menu.Item>Item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
