<script setup lang="ts">
import type { PropType } from 'vue';
import { Accordion } from '../../src/accordion';
import { Collapsible } from '../../src/collapsible';
import { Combobox } from '../../src/combobox';
import { Dialog } from '../../src/dialog';
import { Field } from '../../src/field';
import { Fieldset } from '../../src/fieldset';
import { Input } from '../../src/input';
import { Menu } from '../../src/menu';
import { Meter } from '../../src/meter';
import { Popover } from '../../src/popover';
import { Progress } from '../../src/progress';
import { Select } from '../../src/select';
import { Slider } from '../../src/slider';
import { Tabs } from '../../src/tabs';
import { Toast } from '../../src/toast';
import PartWithElementId from './PartWithElementId.vue';

// The parts of `family` that another part names by their `id`. The part that names them has
// `data-names`, and calls `updated` after each update of its own.
defineProps({
  family: { type: String, required: true },
  scene: {
    type: Object as PropType<{ id?: string | null; shown?: boolean }>,
    default: () => ({}),
  },
  updated: { type: Function as PropType<() => void>, default: () => {} },
});
const toast = { id: 'a' };
</script>

<template>
  <Accordion.Root v-if="family === 'accordion'" :default-value="['a']">
    <Accordion.Item value="a">
      <Accordion.Header>
        <PartWithElementId :part="Accordion.Trigger" name="trigger" :scene="scene" />
      </Accordion.Header>
      <Accordion.Panel data-names="trigger" @vue:updated="updated">Content</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
  <Accordion.Root v-else-if="family === 'accordion panel'" :default-value="['a']">
    <Accordion.Item value="a">
      <Accordion.Header>
        <Accordion.Trigger data-names="panel" @vue:updated="updated">Trigger</Accordion.Trigger>
      </Accordion.Header>
      <PartWithElementId :part="Accordion.Panel" name="panel" :scene="scene" />
    </Accordion.Item>
  </Accordion.Root>
  <Collapsible.Root v-else-if="family === 'collapsible'" default-open>
    <Collapsible.Trigger data-names="panel" @vue:updated="updated">Trigger</Collapsible.Trigger>
    <PartWithElementId :part="Collapsible.Panel" name="panel" :scene="scene" />
  </Collapsible.Root>
  <Combobox.Root v-else-if="family === 'combobox'" :items="['a']">
    <PartWithElementId :part="Combobox.Label" name="label" :scene="scene" />
    <Combobox.Input data-names="label" @vue:updated="updated" />
  </Combobox.Root>
  <Combobox.Root v-else-if="family === 'combobox group'" default-open>
    <Combobox.Input aria-label="Items" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Group data-names="label" @vue:updated="updated">
              <PartWithElementId :part="Combobox.GroupLabel" name="label" :scene="scene" />
              <Combobox.Item value="a">A</Combobox.Item>
            </Combobox.Group>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <Dialog.Root v-else-if="family === 'dialog'" default-open :modal="false">
    <Dialog.Portal>
      <Dialog.Popup data-names="title description" @vue:updated="updated">
        <PartWithElementId :part="Dialog.Title" name="title" :scene="scene" />
        <PartWithElementId :part="Dialog.Description" name="description" :scene="scene" />
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
  <Field.Root v-else-if="family === 'field'" invalid>
    <PartWithElementId :part="Field.Label" name="label" :scene="scene" />
    <Input data-names="label description error" @vue:updated="updated" />
    <PartWithElementId :part="Field.Description" name="description" :scene="scene" />
    <PartWithElementId :part="Field.Error" name="error" :scene="scene" />
  </Field.Root>
  <Fieldset.Root v-else-if="family === 'fieldset'" data-names="legend" @vue:updated="updated">
    <PartWithElementId :part="Fieldset.Legend" name="legend" :scene="scene" />
  </Fieldset.Root>
  <Menu.Root v-else-if="family === 'menu'" default-open :modal="false">
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup aria-label="Items">
          <Menu.Group data-names="label" @vue:updated="updated">
            <PartWithElementId :part="Menu.GroupLabel" name="label" :scene="scene" />
            <Menu.Item>Item</Menu.Item>
          </Menu.Group>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <Meter.Root v-else-if="family === 'meter'" :value="30" data-names="label" @vue:updated="updated">
    <PartWithElementId :part="Meter.Label" name="label" :scene="scene" />
  </Meter.Root>
  <Popover.Root v-else-if="family === 'popover'" default-open>
    <Popover.Trigger>Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-names="title description" @vue:updated="updated">
          <PartWithElementId :part="Popover.Title" name="title" :scene="scene" />
          <PartWithElementId :part="Popover.Description" name="description" :scene="scene" />
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
  <Progress.Root
    v-else-if="family === 'progress'"
    :value="30"
    data-names="label"
    @vue:updated="updated"
  >
    <PartWithElementId :part="Progress.Label" name="label" :scene="scene" />
  </Progress.Root>
  <Select.Root v-else-if="family === 'select'">
    <PartWithElementId :part="Select.Label" name="label" :scene="scene" />
    <Select.Trigger data-names="label" @vue:updated="updated"><Select.Value /></Select.Trigger>
  </Select.Root>
  <Select.Root v-else-if="family === 'select group'" default-open :modal="false">
    <Select.Trigger aria-label="Items"><Select.Value /></Select.Trigger>
    <Select.Portal>
      <Select.Positioner :align-item-with-trigger="false">
        <Select.Popup>
          <Select.Group data-names="label" @vue:updated="updated">
            <PartWithElementId :part="Select.GroupLabel" name="label" :scene="scene" />
            <Select.Item value="a">A</Select.Item>
          </Select.Group>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <Slider.Root
    v-else-if="family === 'slider'"
    :default-value="30"
    data-names="label"
    @vue:updated="updated"
  >
    <PartWithElementId :part="Slider.Label" name="label" :scene="scene" />
    <Slider.Control>
      <Slider.Track><Slider.Thumb /></Slider.Track>
    </Slider.Control>
  </Slider.Root>
  <Tabs.Root v-else-if="family === 'tabs'" default-value="a">
    <Tabs.List>
      <PartWithElementId :part="Tabs.Tab" name="tab" :scene="scene" value="a" />
    </Tabs.List>
    <Tabs.Panel value="a" data-names="tab" @vue:updated="updated">Content</Tabs.Panel>
  </Tabs.Root>
  <Tabs.Root v-else-if="family === 'tabs panel'" default-value="a">
    <Tabs.List>
      <Tabs.Tab value="a" data-names="panel" @vue:updated="updated">Tab</Tabs.Tab>
    </Tabs.List>
    <PartWithElementId :part="Tabs.Panel" name="panel" :scene="scene" value="a" />
  </Tabs.Root>
  <Toast.Provider v-else-if="family === 'toast'">
    <Toast.Viewport aria-label="Notifications">
      <Toast.Root :toast="toast" data-names="title description" @vue:updated="updated">
        <PartWithElementId :part="Toast.Title" name="title" :scene="scene" />
        <PartWithElementId :part="Toast.Description" name="description" :scene="scene" />
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
</template>
