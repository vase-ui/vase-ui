<script setup lang="ts">
import { computed, mergeProps, provide, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { runLast, useButton } from '../common/button';
import {
  dynamic,
  useAsTag,
  useElement,
  useOwnBinding,
  type ElementSlotProps,
} from '../common/element';
import { listItemAttributes, useListItem } from '../list/list';
import { injectSelectRoot, selectItemKey } from './root';
import type { SelectItemProps, SelectItemState } from './types';

const props = withDefaults(defineProps<SelectItemProps>(), { value: null, disabled: false });
defineSlots<{
  default?(scope: { state: SelectItemState }): unknown;
  element?(scope: ElementSlotProps<SelectItemState>): unknown;
}>();

const context = injectSelectRoot('Item');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const isDisabled = computed(() => props.disabled || context.disabled);
const button = useButton({
  element,
  disabled: () => isDisabled.value,
  focusableWhenDisabled: () => true,
  tag: useAsTag(() => props.as, 'div'),
});
const { list } = context;
const listItem = useListItem(list, element, {
  label: () => props.label,
  disabled: () => isDisabled.value,
});
const { highlighted } = listItem;

watch(
  [element, () => props.value],
  ([el, value], _, onCleanup) => {
    if (!el) return;
    context.itemValues.set(el, value);
    onCleanup(() => context.itemValues.delete(el));
  },
  { flush: 'sync', immediate: true },
);
provide(selectItemKey, element);

const selected = computed(() => context.isSelected(props.value));
const state = computed<SelectItemState>(() => ({
  selected: selected.value,
  highlighted: highlighted.value,
  disabled: isDisabled.value,
}));

function onClick(event: MouseEvent) {
  if (!button.stopWhileDisabled(event)) context.select(props.value, event);
}

function onMousedown(event: MouseEvent) {
  if (!button.stopWhileDisabled(event)) list.onMousedown(event);
}

// Space is a character of the typeahead while a string is in progress, so it selects nothing.
function onKeydown(event: KeyboardEvent) {
  if (event.key === ' ' && context.typeahead.typing) context.typeahead.onKeydown(event);
}

// An Enter that selects closes the popup, and the focus goes back to the trigger in the keydown. The
// default of the key would then press the trigger.
function preventEnter(event: KeyboardEvent) {
  if (event.key === 'Enter' && !isDisabled.value) event.preventDefault();
}
function onKeyCapture(event: KeyboardEvent) {
  button.onKeyCapture(event);
  if (event.type === 'keydown') runLast(event, preventEnter);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  const base = {
    role: 'option',
    ...listItemAttributes(list, listItem),
    'aria-selected': selected.value ? 'true' : 'false',
    onClick,
    onKeydown,
  };
  return mergeProps(button.mergeAttributes(base), {
    onKeydownCapture: (event: KeyboardEvent) => runLast(event, preventEnter),
  });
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
    :role="own('option')"
    :aria-selected="selected ? 'true' : 'false'"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :tabindex="list.tabindex(highlighted)"
    :data-highlighted="highlighted ? '' : undefined"
    :onClick="dynamic(onClick)"
    :onMousedown="dynamic(onMousedown)"
    :onMouseup="dynamic(button.stopWhileDisabled)"
    :onPointermove="dynamic(listItem.onPointermove)"
    :onPointerleave="dynamic(listItem.onPointerleave)"
    :onFocus="dynamic(listItem.onFocus)"
    :onKeydown="dynamic(onKeydown)"
    :onKeydownCapture="onKeyCapture"
    :onKeyupCapture="onKeyCapture"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
