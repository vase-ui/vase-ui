<script setup lang="ts">
import type { PropType } from 'vue';
import { Select } from '../../src/select';

// A select of `length` items, in a `Select.List` with `inList`. It counts the renders of the trigger
// and the value with a call in their `element` slots, and the renders of each item with a call that
// reads the scope of its slot. With `withState`, the popup shows its state.
const props = defineProps({
  count: {
    type: Function as PropType<(part: string, scope?: unknown) => string>,
    required: true,
  },
  length: { type: Number, default: 10 },
  inList: Boolean,
  alignItemWithTrigger: Boolean,
  withState: Boolean,
});
const items = Array.from({ length: props.length }, (_, index) => `Item ${index}`);
</script>

<template>
  <Select.Root>
    <Select.Trigger>
      <template #element="{ props, elementRef }">
        <button v-bind="props" :ref="elementRef" data-testid="trigger">
          {{ count('trigger') }}
          <Select.Value>
            <template #element="{ props: valueProps, elementRef: valueRef }">
              <span v-bind="valueProps" :ref="valueRef">{{ count('value') }}</span>
            </template>
          </Select.Value>
        </button>
      </template>
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner" :align-item-with-trigger="alignItemWithTrigger">
        <Select.Popup v-slot="{ state }" data-testid="popup">
          {{ count('popup') }}
          <output v-if="withState" data-testid="state">{{ JSON.stringify(state) }}</output>
          <Select.List v-if="inList">
            <Select.Item
              v-for="item in items"
              :key="item"
              v-slot="{ state: itemState }"
              :value="item"
              >{{ count(item, itemState) }}{{ item }}</Select.Item
            >
          </Select.List>
          <template v-else>
            <Select.Item
              v-for="item in items"
              :key="item"
              v-slot="{ state: itemState }"
              :value="item"
              >{{ count(item, itemState) }}{{ item }}</Select.Item
            >
          </template>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
</template>
