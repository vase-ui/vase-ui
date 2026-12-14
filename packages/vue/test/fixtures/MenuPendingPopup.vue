<script setup lang="ts">
import { Menu } from '../../src/menu';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; closed?: boolean; list?: boolean }>();
</script>

<template>
  <Menu.Root :default-open="!closed">
    <Menu.Trigger aria-label="Choose">Choose</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup id="live">
          <Menu.List v-if="list" id="list" />
          <template v-else>
            <div id="inside">Header</div>
            <Menu.Item>Alpha</Menu.Item>
          </template>
          <PendingBranch v-if="list && scene.pending">
            <Menu.List id="discard" />
          </PendingBranch>
        </Menu.Popup>
        <PendingBranch v-if="!list && scene.pending">
          <Menu.Popup id="discard" :final-focus="false" />
        </PendingBranch>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
