<script setup lang="ts">
import { onMounted, type Component } from 'vue';
import { Combobox } from '../../src/combobox';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Combobox with each of its parts, for `testGivenAttributes`. It is open for a part in its
// portal. A chip needs more than one value, and a row needs a grid. A label would name the input,
// and the name has rules of its own.
const props = defineProps<GivenAttributesProps>();
const name = props.part.replace('Combobox.', '');
const inControl = ['Label', 'InputGroup', 'Input', 'Clear', 'Trigger', 'Icon'].includes(name);
const hasChips = name.startsWith('Chip');
const inPortal = !inControl && !hasChips;
// The popup has its place in the first frame. The input takes the focus then, for the option
// `popupTakesFocus`.
onMounted(() => {
  if (!inPortal) return;
  requestAnimationFrame(() => document.querySelector<HTMLElement>('[role="combobox"]')?.focus());
});
const defaultValue = hasChips ? ['a'] : name === 'Clear' ? 'a' : undefined;
</script>

<template>
  <Combobox.Root
    :multiple="hasChips"
    :grid="name === 'Row'"
    :default-value="defaultValue"
    :default-open="inPortal"
    @value-change="onAct"
    @open-change="name === 'Trigger' && onAct?.()"
  >
    <PartInShape
      :is="Combobox.Label"
      v-if="name === 'Label'"
      v-bind="shapeOf(props, 'Combobox.Label')"
    />
    <PartInShape :is="Combobox.InputGroup" v-bind="shapeOf(props, 'Combobox.InputGroup')">
      <PartInShape :is="Combobox.Chips" v-if="hasChips" v-bind="shapeOf(props, 'Combobox.Chips')">
        <PartInShape :is="Combobox.Chip" v-bind="shapeOf(props, 'Combobox.Chip')">
          <PartInShape
            :is="Combobox.ChipRemove as Component"
            v-bind="shapeOf(props, 'Combobox.ChipRemove')"
          />
        </PartInShape>
      </PartInShape>
      <PartInShape :is="Combobox.Input" v-bind="shapeOf(props, 'Combobox.Input')" />
      <PartInShape :is="Combobox.Clear as Component" v-bind="shapeOf(props, 'Combobox.Clear')" />
      <PartInShape :is="Combobox.Trigger as Component" v-bind="shapeOf(props, 'Combobox.Trigger')">
        <PartInShape :is="Combobox.Icon" v-bind="shapeOf(props, 'Combobox.Icon')" />
      </PartInShape>
    </PartInShape>
    <Combobox.Portal>
      <PartInShape :is="Combobox.Backdrop" v-bind="shapeOf(props, 'Combobox.Backdrop')" />
      <PartInShape :is="Combobox.Positioner" v-bind="shapeOf(props, 'Combobox.Positioner')">
        <PartInShape :is="Combobox.Popup" v-bind="shapeOf(props, 'Combobox.Popup')">
          <PartInShape :is="Combobox.Arrow" v-bind="shapeOf(props, 'Combobox.Arrow')" />
          <PartInShape :is="Combobox.Status" v-bind="shapeOf(props, 'Combobox.Status')" />
          <PartInShape :is="Combobox.Empty" v-bind="shapeOf(props, 'Combobox.Empty')" />
          <PartInShape :is="Combobox.List as Component" v-bind="shapeOf(props, 'Combobox.List')">
            <PartInShape
              :is="Combobox.Row"
              v-if="name === 'Row'"
              v-bind="shapeOf(props, 'Combobox.Row')"
            >
              <Combobox.Item value="a">A</Combobox.Item>
            </PartInShape>
            <PartInShape :is="Combobox.Group" v-else v-bind="shapeOf(props, 'Combobox.Group')">
              <PartInShape
                :is="Combobox.GroupLabel"
                v-bind="shapeOf(props, 'Combobox.GroupLabel')"
              />
              <PartInShape
                :is="Combobox.Item as Component"
                v-bind="shapeOf(props, 'Combobox.Item', { value: 'a' })"
              />
              <PartInShape :is="Combobox.Separator" v-bind="shapeOf(props, 'Combobox.Separator')" />
            </PartInShape>
          </PartInShape>
        </PartInShape>
      </PartInShape>
    </Combobox.Portal>
  </Combobox.Root>
</template>
