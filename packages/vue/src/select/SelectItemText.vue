<script setup lang="ts">
import { inject, watch } from 'vue';
import { createError } from '../common/createError';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { injectSelectRoot, selectItemKey } from './root';
import type { SelectItemTextProps, SelectItemTextState } from './types';

defineProps<SelectItemTextProps>();
defineSlots<{
  default?(scope: { state: SelectItemTextState }): unknown;
  element?(scope: ElementSlotProps<SelectItemTextState>): unknown;
}>();

const context = injectSelectRoot('ItemText');
const item = inject(selectItemKey, null);
if (!item) {
  throw createError(58);
}
const { element, setElement } = useElement<HTMLElement>();
const state: SelectItemTextState = {};

// The popup that covers the trigger puts this text over the text of the value.
watch(
  [() => item.value, element],
  ([itemElement, text], _, onCleanup) => {
    if (!itemElement || !text) return;
    context.itemTexts.set(itemElement, text);
    onCleanup(() => {
      if (context.itemTexts.get(itemElement) === text) context.itemTexts.delete(itemElement);
    });
  },
  { flush: 'sync', immediate: true },
);

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="() => ({})">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else :ref="setElement">
    <slot :state="state" />
  </div>
</template>
