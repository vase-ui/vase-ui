<script setup lang="ts">
import type { PropType } from 'vue';
import { Dialog } from '../../src/dialog';
import { Drawer } from '../../src/drawer';
import { Menu } from '../../src/menu';

// An open submenu whose popup holds an item and an open dialog or drawer with no portal. The dialog
// holds a text input.
defineProps({ kind: { type: String as PropType<'dialog' | 'drawer'>, required: true } });
</script>

<template>
  <Menu.Root default-open>
    <Menu.Trigger>Menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot default-open>
            <Menu.SubmenuTrigger data-key="sub">More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Item</Menu.Item>
                  <Dialog.Root v-if="kind === 'dialog'" default-open :modal="false">
                    <Dialog.Portal disabled>
                      <Dialog.Popup><input data-testid="name" aria-label="Name" /></Dialog.Popup>
                    </Dialog.Portal>
                  </Dialog.Root>
                  <Drawer.Root v-else default-open :modal="false">
                    <Drawer.Portal disabled>
                      <Drawer.Viewport>
                        <Drawer.Popup><input data-testid="name" aria-label="Name" /></Drawer.Popup>
                      </Drawer.Viewport>
                    </Drawer.Portal>
                  </Drawer.Root>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
