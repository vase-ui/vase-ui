<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectDialog } from './root';
import type { DialogTitleProps, DialogTitleState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<DialogTitleProps>();
defineSlots<{
  default?(scope: { state: DialogTitleState }): unknown;
  element?(scope: ElementSlotProps<DialogTitleState>): unknown;
}>();

const { root } = injectDialog('Title');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const title = useElementId(element, () => props.id);
const state: DialogTitleState = {};

onScopeDispose(root.addLabel('title', title));

function elementProps() {
  return mergeProps({ id: title.ownId }, attrs);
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
