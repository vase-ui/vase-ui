<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs, useId } from 'vue';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { groupOfData } from './filter';
import { injectComboboxRoot } from './root';
import type { ComboboxListProps, ComboboxListState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<ComboboxListProps>();
defineSlots<{
  default?(scope: { state: ComboboxListState }): unknown;
  /** Renders each item that the filter keeps. */
  item?(scope: { item: any; index: number }): unknown;
  element?(scope: ElementSlotProps<ComboboxListState>): unknown;
}>();

const context = injectComboboxRoot('List');
// The list names a label of the combobox or of its field, which can come after it.
useDeferredServerRender();
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const elementId = computed(() => givenId(props.id) ?? generatedId);
const removeList = context.setList({
  get element() {
    return element.value;
  },
  get id() {
    return elementId.value;
  },
});
onScopeDispose(removeList);

const state = computed<ComboboxListState>(() => ({ empty: context.empty }));

// Vue makes a string of the key of a slot in a `v-for`, so an object needs a string of its own. A
// group that the filter gives takes the key of its group in the data.
const objectKeys = new WeakMap<object, string>();
let objectCount = 0;
function keyOf(item: unknown) {
  if ((typeof item !== 'object' && typeof item !== 'function') || item === null)
    return `${typeof item} ${String(item)}`;
  const data = groupOfData(item);
  let key = objectKeys.get(data);
  if (key === undefined) {
    key = `object ${String(objectCount++)}`;
    objectKeys.set(data, key);
  }
  return key;
}

function elementProps() {
  return mergeProps(
    {
      id: elementId.value,
      role: context.grid ? 'grid' : 'listbox',
      ...context.listName(attrs),
      'aria-multiselectable': context.mode === 'multiple' ? 'true' : undefined,
      // In a grid the attribute says that the cells cannot change.
      'aria-readonly': context.readonly && !context.grid ? 'true' : undefined,
      'data-empty': context.empty ? '' : undefined,
      // A press in the list keeps the focus on the input (test/measurements/combobox.test.ts, "a
      // press in a popup while a text input has the focus").
      onMousedown: (event: MouseEvent) => event.preventDefault(),
    },
    attrs,
  );
}

defineExpose({ element });
</script>

<!-- The item gives the key of its nodes, so an item keeps its element when the filter moves it. A
key in the slot cannot do this: Vue compares the keys of the children of one fragment only. -->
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
    <template v-for="(item, index) in context.filteredItems" :key="keyOf(item)">
      <slot name="item" :item="item" :index="index" />
    </template>
  </component>
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
    <template v-for="(item, index) in context.filteredItems" :key="keyOf(item)">
      <slot name="item" :item="item" :index="index" />
    </template>
  </div>
</template>
