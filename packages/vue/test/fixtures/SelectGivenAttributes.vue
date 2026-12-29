<script setup lang="ts">
import type { Component } from 'vue';
import { Select } from '../../src/select';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Select with each of its parts, for `testGivenAttributes`. It is open for a part in its portal.
// The popup of its own test has no `Select.List`, so it is the list. The list scrolls for a scroll
// arrow. A label would name the trigger, and the name has rules of its own.
const props = defineProps<GivenAttributesProps>();
const name = props.part.replace('Select.', '');
const inPortal = !['Label', 'Trigger', 'Value', 'Icon'].includes(name);
const scrolls = name.startsWith('Scroll');
const listStyle = scrolls ? { style: 'max-height: 40px; overflow-y: auto' } : {};
</script>

<template>
  <Select.Root
    :default-open="inPortal"
    :default-value="name === 'ScrollUpArrow' ? 'b' : undefined"
    @value-change="onAct"
    @open-change="name === 'Trigger' && onAct?.()"
  >
    <PartInShape
      :is="Select.Label"
      v-if="name === 'Label'"
      v-bind="shapeOf(props, 'Select.Label')"
    />
    <PartInShape :is="Select.Trigger as Component" v-bind="shapeOf(props, 'Select.Trigger')">
      <PartInShape :is="Select.Value" v-bind="shapeOf(props, 'Select.Value')" />
      <PartInShape :is="Select.Icon" v-bind="shapeOf(props, 'Select.Icon')" />
    </PartInShape>
    <Select.Portal>
      <PartInShape :is="Select.Backdrop" v-bind="shapeOf(props, 'Select.Backdrop')" />
      <PartInShape
        :is="Select.Positioner"
        v-bind="shapeOf(props, 'Select.Positioner', { alignItemWithTrigger: false })"
      >
        <PartInShape :is="Select.Popup" v-bind="shapeOf(props, 'Select.Popup')">
          <Select.Item v-if="name === 'Popup'" value="a">A</Select.Item>
          <template v-else>
            <PartInShape :is="Select.Arrow" v-bind="shapeOf(props, 'Select.Arrow')" />
            <PartInShape
              :is="Select.ScrollUpArrow"
              v-bind="shapeOf(props, 'Select.ScrollUpArrow', { keepMounted: true })"
            />
            <PartInShape :is="Select.List" v-bind="shapeOf(props, 'Select.List', listStyle)">
              <PartInShape :is="Select.Group" v-bind="shapeOf(props, 'Select.Group')">
                <PartInShape :is="Select.GroupLabel" v-bind="shapeOf(props, 'Select.GroupLabel')" />
                <PartInShape
                  :is="Select.Item as Component"
                  v-bind="shapeOf(props, 'Select.Item', { value: 'a' })"
                >
                  <PartInShape :is="Select.ItemText" v-bind="shapeOf(props, 'Select.ItemText')" />
                </PartInShape>
              </PartInShape>
              <PartInShape :is="Select.Separator" v-bind="shapeOf(props, 'Select.Separator')" />
              <template v-if="scrolls">
                <div style="height: 100px" />
                <Select.Item value="b">B</Select.Item>
              </template>
            </PartInShape>
            <PartInShape
              :is="Select.ScrollDownArrow"
              v-bind="shapeOf(props, 'Select.ScrollDownArrow', { keepMounted: true })"
            />
          </template>
        </PartInShape>
      </PartInShape>
    </Select.Portal>
  </Select.Root>
</template>
