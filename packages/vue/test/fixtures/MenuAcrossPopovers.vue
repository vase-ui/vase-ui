<script setup lang="ts">
import { Menu } from '../../src/menu';
import { Popover } from '../../src/popover';

// Two open popovers, each with a trigger of one menu, whose id is `one` or `two`. The menu has a
// submenu.
defineProps<{ handle: InstanceType<typeof Menu.Handle> }>();
</script>

<template>
  <Popover.Root v-for="id in ['one', 'two']" :key="id" default-open>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup :data-testid="`popover-${id}`">
          <Menu.Trigger :id="id" :handle="handle">{{ id }}</Menu.Trigger>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
  <Menu.Root :handle="handle">
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup">
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-key="sub">More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup><Menu.Item data-key="nested">Nested</Menu.Item></Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
