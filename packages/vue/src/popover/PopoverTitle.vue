<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs, useId } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { injectPopoverRoot } from './root';
import type { PopoverTitleProps, PopoverTitleState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<PopoverTitleProps>();
defineSlots<{
  default?(scope: { state: PopoverTitleState }): unknown;
  element?(scope: ElementSlotProps<PopoverTitleState>): unknown;
}>();

const { root } = injectPopoverRoot('Title');
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const elementId = computed(() => givenId(props.id) ?? generatedId);
const state: PopoverTitleState = {};

const unregister = root.addLabel('title', {
  get id() {
    return elementId.value;
  },
});
onScopeDispose(unregister);

function elementProps() {
  return mergeProps({ id: elementId.value }, attrs);
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <h2 v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </h2>
</template>
