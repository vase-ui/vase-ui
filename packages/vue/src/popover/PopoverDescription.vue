<script setup lang="ts">
import { onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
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
const { element, setElement } = useElement<HTMLElement>();
const description = useElementId(element, () => props.id);
const state: PopoverDescriptionState = {};

onScopeDispose(root.addLabel('description', description));

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="{ id: description.ownId, ...attrs }"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" :id="description.ownId" v-bind="attrs" :ref="setElement">
    <slot :state="state" />
  </component>
  <p v-else :id="description.ownId" v-bind="attrs" :ref="setElement">
    <slot :state="state" />
  </p>
</template>
