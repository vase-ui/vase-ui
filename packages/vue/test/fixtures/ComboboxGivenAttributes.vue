<script setup lang="ts">
import type { Component, PropType } from 'vue';
import { Combobox } from '../../src/combobox';
import PartInShape from './PartInShape.vue';
import type { PartShape } from './partShape';

// An open Combobox with one item, for `testGivenAttributes`.
defineProps({
  shape: { type: String as PropType<PartShape>, required: true },
  tag: { type: String, required: true },
  attributes: { type: Object as PropType<Record<string, unknown>>, required: true },
  onAct: { type: Function as PropType<() => void>, default: () => {} },
});
</script>

<template>
  <Combobox.Root default-open @value-change="onAct">
    <Combobox.Input aria-label="Combobox" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <PartInShape
              :is="Combobox.Item as Component"
              :shape="shape"
              :tag="tag"
              :attributes="{ value: 'a', ...attributes }"
            />
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>
