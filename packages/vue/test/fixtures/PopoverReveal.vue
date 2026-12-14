<script setup lang="ts">
import { Popover } from '../../src/popover';
import PendingBranch from './PendingBranch.vue';

defineProps<{
  gate: Promise<void>;
  scene: { value: string | null; discard?: boolean; first?: boolean };
}>();
</script>

<template>
  <Popover.Root default-open :trigger-id="scene.value">
    <Popover.Trigger v-if="scene.first" id="a" style="margin-left: 300px">One</Popover.Trigger>
    <PendingBranch v-if="!scene.discard" :gate>
      <Popover.Trigger v-if="scene.first === undefined" id="a">One</Popover.Trigger>
      <Popover.Trigger id="b">Two</Popover.Trigger>
    </PendingBranch>
    <Popover.Portal disabled>
      <Popover.Positioner>
        <Popover.Popup>
          <Popover.Viewport id="viewport">Text</Popover.Viewport>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>
