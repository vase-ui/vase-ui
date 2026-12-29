<script setup lang="ts">
import { onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectPopoverRoot } from './root';
import type { PopoverDescriptionProps, PopoverDescriptionState } from './types';

const props = defineProps<PopoverDescriptionProps>();
defineSlots<{
  default?(scope: { state: PopoverDescriptionState }): unknown;
  element?(scope: ElementSlotProps<PopoverDescriptionState>): unknown;
}>();

const { root } = injectPopoverRoot('Description');
const { element, setElement } = useElement<HTMLElement>();
const description = useElementId(element, () => props.id);
const state: PopoverDescriptionState = {};

onScopeDispose(root.addLabel('description', description));

// The attributes of the template, for the `element` slot.
const ownProps = () => ({ id: description.ownId });

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="description.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :id="description.ownId" :ref="setElement">
    <slot :state="state" />
  </component>
  <p v-else :id="description.ownId" :ref="setElement">
    <slot :state="state" />
  </p>
</template>
