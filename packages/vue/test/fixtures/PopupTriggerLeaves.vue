<script setup lang="ts">
import { ref, type PropType } from 'vue';
import { Combobox } from '../../src/combobox';
import { Menu } from '../../src/menu';
import { Popover } from '../../src/popover';
import { Select } from '../../src/select';

// One popup. With `leaves`, its trigger is in the DOM only while the popup is closed. With a
// `handle`, the trigger of the popover is outside the root, before it.
defineProps({
  family: {
    type: String as PropType<'Popover' | 'Menu' | 'Select' | 'Combobox'>,
    required: true,
  },
  leaves: Boolean,
  handle: Object as PropType<InstanceType<typeof Popover.Handle>>,
  positioner: Object as PropType<Record<string, unknown>>,
});
const open = ref(false);
defineExpose({ open: () => (open.value = true) });
</script>

<template>
  <template v-if="family === 'Popover'">
    <Popover.Trigger v-if="handle && !(leaves && open)" :handle class="leaving-trigger">
      Add
    </Popover.Trigger>
    <Popover.Root v-model:open="open" :handle>
      <Popover.Trigger v-if="!handle && !(leaves && open)" class="leaving-trigger">
        Add
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner data-testid="positioner" v-bind="positioner">
          <Popover.Popup data-testid="popup"><button>First</button></Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </template>
  <Menu.Root v-else-if="family === 'Menu'" v-model:open="open" :modal="false">
    <Menu.Trigger v-if="!(leaves && open)" class="leaving-trigger">Add</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner data-testid="positioner" v-bind="positioner">
        <Menu.Popup data-testid="popup"><Menu.Item>Item</Menu.Item></Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <Select.Root v-else-if="family === 'Select'" v-model:open="open">
    <Select.Trigger v-if="!(leaves && open)" class="leaving-trigger">Add</Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner" v-bind="positioner">
        <Select.Popup data-testid="popup">
          <Select.Item value="apple"><Select.ItemText>Apple</Select.ItemText></Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <Combobox.Root v-else v-model:open="open">
    <Combobox.Trigger v-if="!(leaves && open)" class="leaving-trigger">Add</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner data-testid="positioner" v-bind="positioner">
        <Combobox.Popup data-testid="popup">
          <Combobox.Input aria-label="Fruit" />
          <Combobox.List><Combobox.Item value="Apple">Apple</Combobox.Item></Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>

<style>
.leaving-trigger {
  position: absolute;
  left: 200px;
  top: 100px;
  width: 80px;
  height: 30px;
}
</style>
