<script setup lang="ts">
import type { Component } from 'vue';
import { Menu } from '../../src/menu';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Menu with each of its parts but those of a filter, for `testGivenAttributes`. It is open for
// each part but its trigger.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <Menu.Root :default-open="part !== 'Menu.Trigger'" @open-change="onAct">
    <PartInShape :is="Menu.Trigger as Component" v-bind="shapeOf(props, 'Menu.Trigger')" />
    <Menu.Portal>
      <PartInShape :is="Menu.Backdrop" v-bind="shapeOf(props, 'Menu.Backdrop')" />
      <PartInShape :is="Menu.Positioner" v-bind="shapeOf(props, 'Menu.Positioner')">
        <PartInShape :is="Menu.Popup" v-bind="shapeOf(props, 'Menu.Popup')">
          <PartInShape :is="Menu.Arrow" v-bind="shapeOf(props, 'Menu.Arrow')" />
          <PartInShape :is="Menu.Viewport" v-bind="shapeOf(props, 'Menu.Viewport')">
            <PartInShape :is="Menu.Item" v-bind="shapeOf(props, 'Menu.Item')" />
            <PartInShape
              :is="Menu.LinkItem"
              v-bind="shapeOf(props, 'Menu.LinkItem', { closeOnClick: true })"
            />
            <PartInShape
              :is="Menu.CheckboxItem"
              v-bind="shapeOf(props, 'Menu.CheckboxItem', { onCheckedChange: onAct })"
            />
            <PartInShape :is="Menu.Group" v-bind="shapeOf(props, 'Menu.Group')">
              <PartInShape :is="Menu.GroupLabel" v-bind="shapeOf(props, 'Menu.GroupLabel')" />
            </PartInShape>
            <PartInShape
              :is="Menu.RadioGroup as Component"
              v-bind="shapeOf(props, 'Menu.RadioGroup', { disabled: part === 'Menu.RadioGroup' })"
              @value-change="onAct"
            >
              <Menu.GroupLabel>Radio items</Menu.GroupLabel>
              <PartInShape
                :is="Menu.RadioItem as Component"
                v-bind="shapeOf(props, 'Menu.RadioItem', { value: 'a' })"
              />
            </PartInShape>
            <Menu.SubmenuRoot @open-change="onAct">
              <PartInShape
                :is="Menu.SubmenuTrigger"
                v-bind="shapeOf(props, 'Menu.SubmenuTrigger')"
              />
            </Menu.SubmenuRoot>
          </PartInShape>
        </PartInShape>
      </PartInShape>
    </Menu.Portal>
  </Menu.Root>
</template>
