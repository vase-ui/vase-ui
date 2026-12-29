<script setup lang="ts">
import { Menu } from '../../src/menu';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An open Menu with the parts of a filter, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <Menu.FilterProvider default-value="i" @value-change="onAct">
    <Menu.Root default-open>
      <Menu.Trigger>Menu</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <PartInShape :is="Menu.Input" v-bind="shapeOf(props, 'Menu.Input')" />
            <PartInShape :is="Menu.Clear" v-bind="shapeOf(props, 'Menu.Clear')" />
            <PartInShape :is="Menu.List" v-bind="shapeOf(props, 'Menu.List')">
              <Menu.Item>Item</Menu.Item>
            </PartInShape>
            <PartInShape :is="Menu.Empty" v-bind="shapeOf(props, 'Menu.Empty')" />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
</template>
