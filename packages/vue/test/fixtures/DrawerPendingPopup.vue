<script setup lang="ts">
import { Drawer } from '../../src/drawer';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean }; closed?: boolean }>();
</script>

<template>
  <Drawer.Root :default-open="!closed">
    <Drawer.Trigger>Open</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup id="live"><button>Inside</button></Drawer.Popup>
        <PendingBranch v-if="scene.pending">
          <Drawer.Popup id="discard" :final-focus="false">Other</Drawer.Popup>
        </PendingBranch>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
</template>
