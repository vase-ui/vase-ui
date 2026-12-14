<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs, useId } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { injectPopoverRoot } from './root';
import type { PopoverDescriptionProps, PopoverDescriptionState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<PopoverDescriptionProps>();
defineSlots<{
  default?(scope: { state: PopoverDescriptionState }): unknown;
  element?(scope: ElementSlotProps<PopoverDescriptionState>): unknown;
}>();

const { root } = injectPopoverRoot('Description');
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const elementId = computed(() => givenId(props.id) ?? generatedId);
const state: PopoverDescriptionState = {};

const unregister = root.addLabel('description', {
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
  <p v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </p>
</template>
