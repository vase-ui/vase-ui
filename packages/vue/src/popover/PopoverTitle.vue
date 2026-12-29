<script setup lang="ts">
import { onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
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
const { element, setElement } = useElement<HTMLElement>();
const title = useElementId(element, () => props.id);
const state: PopoverTitleState = {};

onScopeDispose(root.addLabel('title', title));

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="{ id: title.ownId, ...attrs }"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" :id="title.ownId" v-bind="attrs" :ref="setElement">
    <slot :state="state" />
  </component>
  <h2 v-else :id="title.ownId" v-bind="attrs" :ref="setElement">
    <slot :state="state" />
  </h2>
</template>
