<script setup lang="ts">
import type { Component, PropType } from 'vue';
import { Select } from '../../src/select';
import PartInShape from './PartInShape.vue';
import type { PartShape } from './partShape';

// An open Select with one item, for `testGivenAttributes`.
defineProps({
  shape: { type: String as PropType<PartShape>, required: true },
  tag: { type: String, required: true },
  attributes: { type: Object as PropType<Record<string, unknown>>, required: true },
  onAct: { type: Function as PropType<() => void>, default: () => {} },
});
</script>

<template>
  <Select.Root default-open @value-change="onAct">
    <Select.Trigger aria-label="Select" />
    <Select.Portal>
      <Select.Positioner :align-item-with-trigger="false">
        <Select.Popup>
          <Select.List>
            <PartInShape
              :is="Select.Item as Component"
              :shape="shape"
              :tag="tag"
              :attributes="{ value: 'a', ...attributes }"
            />
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
</template>
