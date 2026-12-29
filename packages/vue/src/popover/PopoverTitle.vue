<script setup lang="ts">
import { onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectPopoverRoot } from './root';
import type { PopoverTitleProps, PopoverTitleState } from './types';

const props = defineProps<PopoverTitleProps>();
defineSlots<{
  default?(scope: { state: PopoverTitleState }): unknown;
  element?(scope: ElementSlotProps<PopoverTitleState>): unknown;
}>();

const { root } = injectPopoverRoot('Title');
const { element, setElement } = useElement<HTMLElement>();
const title = useElementId(element, () => props.id);
const state: PopoverTitleState = {};

onScopeDispose(root.addLabel('title', title));

// The attributes of the template, for the `element` slot.
const ownProps = () => ({ id: title.ownId });

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="title.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :id="title.ownId" :ref="setElement">
    <slot :state="state" />
  </component>
  <h2 v-else :id="title.ownId" :ref="setElement">
    <slot :state="state" />
  </h2>
</template>
