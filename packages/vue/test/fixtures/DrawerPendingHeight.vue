<script setup lang="ts">
import { Drawer } from '../../src/drawer';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Drawer.Root default-open>
    <Drawer.Portal disabled>
      <Drawer.Viewport>
        <Drawer.Popup id="parent" style="height: 400px">
          <Drawer.Root default-open>
            <Drawer.Portal disabled>
              <Drawer.Viewport>
                <Drawer.Popup style="height: 300px">Child</Drawer.Popup>
                <PendingBranch v-if="scene.pending">
                  <Drawer.Popup style="height: 50px">Other</Drawer.Popup>
                </PendingBranch>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
</template>
