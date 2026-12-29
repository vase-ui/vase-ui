<script setup lang="ts">
import type { Component } from 'vue';
import { Menu } from '../../src/menu';
import { Menubar } from '../../src/menubar';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Menubar with one closed menu, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Menubar" v-bind="shapeOf(props, 'Menubar')">
    <Menu.Root @open-change="onAct">
      <PartInShape :is="Menu.Trigger as Component" v-bind="shapeOf(props, 'Menu.Trigger')" />
      <Menu.Portal>
        <Menu.Positioner><Menu.Popup>Popup</Menu.Popup></Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </PartInShape>
</template>
