<script setup lang="ts">
import { Drawer } from '../../src/drawer';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Drawer.Root default-open>
    <Drawer.Trigger>Open</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup id="live">Visible</Drawer.Popup>
        <PendingBranch v-if="scene.pending">
          <Drawer.Popup id="discard">Other</Drawer.Popup>
        </PendingBranch>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
</template>
