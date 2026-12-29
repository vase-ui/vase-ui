<script setup lang="ts">
import { onScopeDispose, provide, shallowReactive } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import {
  byDocumentOrder,
  useElement,
  useOwnBinding,
  type ElementSlotProps,
} from '../common/element';
import { ownerWindow } from '../common/owner';
import { register } from '../common/registry';
import { chipsKey, injectComboboxRoot, pressAroundInput, type ChipsContext } from './root';
import type { ComboboxChipsProps, ComboboxChipsState } from './types';

defineProps<ComboboxChipsProps>();
defineSlots<{
  default?(scope: { state: ComboboxChipsState }): unknown;
  element?(scope: ElementSlotProps<ComboboxChipsState>): unknown;
}>();

const context = injectComboboxRoot('Chips');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
onScopeDispose(context.addInside(() => element.value));
const chips = shallowReactive<HTMLElement[]>([]);
const state: ComboboxChipsState = {};

function ordered() {
  return chips.filter((chip) => chip.isConnected).sort(byDocumentOrder);
}

const chipsContext: ChipsContext = {
  rtl() {
    const el = element.value;
    return !!el && ownerWindow(el).getComputedStyle(el).direction === 'rtl';
  },
  focusChip(index) {
    const chip = ordered().at(index);
    // Only a key calls this (`focusFirst` of `common/keys.ts`).
    chip?.focus({ focusVisible: true });
    return !!chip;
  },
  addChip: (chip) => register(chips, chip),
  indexOf: (chip) => ordered().indexOf(chip),
};
provide(chipsKey, chipsContext);

const onMousedown = (event: MouseEvent) => pressAroundInput(context, event);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { role: context.hasValue ? 'toolbar' : undefined, onMousedown };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :role="own(context.hasValue ? 'toolbar' : undefined)"
    :onMousedown="onMousedown"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
