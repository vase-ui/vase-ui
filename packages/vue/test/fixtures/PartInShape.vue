<script setup lang="ts">
import type { Component, PropType } from 'vue';
import type { PartShape } from './partShape';

// The part `is` with the given attributes, on its own element, on the tag of `as`, or on the element
// of its `element` slot. `tag` is the tag of its own element. The part of a test has a `shape`, and
// a part around it or in it has none.
defineProps({
  is: { type: Object as PropType<Component>, required: true },
  shape: String as PropType<PartShape>,
  tag: String,
  attributes: Object as PropType<Record<string, unknown>>,
});
const VOID_TAGS = ['input', 'img'];
</script>

<template>
  <component
    :is="is"
    :as="shape === 'as' ? tag : undefined"
    :data-testid="shape && 'part'"
    v-bind="attributes"
  >
    <template v-if="shape === 'slot'" #element="{ props, elementRef }">
      <component :is="tag" v-if="VOID_TAGS.includes(tag!)" v-bind="props" :ref="elementRef" />
      <component :is="tag" v-else v-bind="props" :ref="elementRef"><slot>Part</slot></component>
    </template>
    <template #default><slot>Part</slot></template>
  </component>
</template>
