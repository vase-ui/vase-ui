<script setup lang="ts">
import type { Component, PropType } from 'vue';
import type { PartShape } from './partShape';

// The part `is` with the given attributes, on its own element, on the tag of `as`, or on the element
// of its `element` slot. `tag` is the tag of its own element.
defineProps({
  is: { type: Object as PropType<Component>, required: true },
  shape: { type: String as PropType<PartShape>, required: true },
  tag: { type: String, required: true },
  attributes: { type: Object as PropType<Record<string, unknown>>, required: true },
});
</script>

<template>
  <component :is="is" :as="shape === 'as' ? tag : undefined" data-testid="part" v-bind="attributes">
    <template v-if="shape === 'slot'" #element="{ props, elementRef }">
      <component :is="tag" v-bind="props" :ref="elementRef">Part</component>
    </template>
    <template #default>Part</template>
  </component>
</template>
