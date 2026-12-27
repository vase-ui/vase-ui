<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectDialog } from './root';
import type { DialogDescriptionProps, DialogDescriptionState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<DialogDescriptionProps>();
defineSlots<{
  default?(scope: { state: DialogDescriptionState }): unknown;
  element?(scope: ElementSlotProps<DialogDescriptionState>): unknown;
}>();

const { root } = injectDialog('Description');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const description = useElementId(element, () => props.id);
const state: DialogDescriptionState = {};

onScopeDispose(root.addLabel('description', description));

function elementProps() {
  return mergeProps({ id: description.ownId }, attrs);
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
