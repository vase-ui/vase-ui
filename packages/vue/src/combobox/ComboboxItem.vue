<script setup lang="ts">
import { computed, inject, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { dynamic, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { listItemAttributes, useListItem } from '../list/list';
import { injectComboboxRoot, rowKey } from './root';
import type { ComboboxItemProps, ComboboxItemState } from './types';

const props = withDefaults(defineProps<ComboboxItemProps>(), {
  value: null,
  index: undefined,
  disabled: false,
});
defineSlots<{
  default?(scope: { state: ComboboxItemState }): unknown;
  element?(scope: ElementSlotProps<ComboboxItemState>): unknown;
}>();

const context = injectComboboxRoot('Item');
const inRow = inject(rowKey, false);
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

// Each value that the item reads is a primitive of its own, so a highlight step renders only the
// two items whose highlight changes (discussion #665).
const isDisabled = computed(() => context.disabled || props.disabled);
const selected = computed(() => context.isSelected(props.value));
const { list } = context;
const listItem = useListItem(list, element, {
  disabled: () => isDisabled.value,
  value: () => props.value,
  index: () => props.index,
});
const { highlighted } = listItem;

const state = computed<ComboboxItemState>(() => ({
  disabled: isDisabled.value,
  selected: selected.value,
  highlighted: highlighted.value,
}));

// A disabled item calls no click listener of the developer, as a disabled button does not.
function onClick(event: MouseEvent) {
  if (isDisabled.value) event.stopImmediatePropagation();
  else context.select(props.value, event);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    ...listItemAttributes(list, listItem),
    id: givenId(props.id) ?? generatedId,
    role: inRow ? 'gridcell' : 'option',
    'aria-selected': context.mode === 'none' ? undefined : selected.value ? 'true' : 'false',
    'aria-disabled': isDisabled.value ? 'true' : undefined,
    onClick,
  };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" v-bind="ownProps()">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :id="givenId(props.id) ?? generatedId"
    :role="own(inRow ? 'gridcell' : 'option')"
    :aria-selected="context.mode === 'none' ? undefined : selected ? 'true' : 'false'"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :tabindex="list.tabindex(highlighted)"
    :data-highlighted="highlighted ? '' : undefined"
    :onClick="dynamic(onClick)"
    :onMousedown="dynamic(listItem.onMousedown)"
    :onPointermove="dynamic(listItem.onPointermove)"
    :onPointerleave="dynamic(listItem.onPointerleave)"
    :onFocus="dynamic(listItem.onFocus)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
