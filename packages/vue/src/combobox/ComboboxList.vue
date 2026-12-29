<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, toRaw, useAttrs, useId } from 'vue';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { isGroupedItems, type Group } from '../common/resolveValueLabel';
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
// new object with the identity of an item keeps the element of that item, as at a refetch.
const objectKeys = new WeakMap<object, string>();
let objectCount = 0;
const isObject = (value: unknown): value is object =>
  (typeof value === 'object' && value !== null) || typeof value === 'function';
function keyOf(identity: unknown) {
  if (!isObject(identity)) return `${typeof identity} ${String(identity)}`;
  const object = toRaw(identity);
  let key = objectKeys.get(object);
  if (key === undefined) {
    key = `object ${String(objectCount++)}`;
    objectKeys.set(object, key);
  }
  return key;
}
// A refetch gives new group objects, so a group is the primitive values of its fields, such as the
// `value` of its heading. A group with no such field is its object in the data.
function groupIdentity(group: Group) {
  const fields = Object.entries(group)
    .filter(([, value]) => !isObject(value))
    .map(([name, value]) => `${name} ${keyOf(value)}`)
    .sort();
  return fields.length > 0 ? JSON.stringify(fields) : groupOfData(group);
}
// Items with the same identity get a count, so that no two keys are equal.
const keys = computed(() => {
  const items = context.filteredItems;
  const grouped = isGroupedItems(items);
  const counts = new Map<string, number>();
  return items.map((item) => {
    const key = keyOf(grouped ? groupIdentity(item as Group) : context.identityOf(item));
    const count = counts.get(key) ?? 0;
    counts.set(key, count + 1);
    return `${String(count)} ${key}`;
  });
});

// In a grid the attribute says that the cells cannot change.
const ariaReadonly = () => (context.readonly && !context.grid ? 'true' : undefined);

// A press in the list keeps the focus on the input (test/measurements/combobox.test.ts, "a press in
// a popup while a text input has the focus").
const onMousedown = (event: MouseEvent) => event.preventDefault();

// The attributes of the developer, and then the name of the list.
const givenAndName = () => ({ ...attrs, ...context.listName(attrs) });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId.value,
      role: context.grid ? 'grid' : 'listbox',
      'aria-multiselectable': context.mode === 'multiple' ? 'true' : undefined,
      'aria-readonly': ariaReadonly(),
      'data-empty': context.empty ? '' : undefined,
      onMousedown,
    },
    givenAndName(),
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
    <template v-for="(item, index) in context.filteredItems" :key="keys[index]">
      <slot name="item" :item="item" :index="index" />
    </template>
  </component>
  <div
    v-else
    :id="elementId"
    :role="context.grid ? 'grid' : 'listbox'"
    :aria-multiselectable="context.mode === 'multiple' ? 'true' : undefined"
    :aria-readonly="ariaReadonly()"
    :data-empty="context.empty ? '' : undefined"
    :onMousedown="onMousedown"
    v-bind="givenAndName()"
    :ref="setElement"
  >
    <slot :state="state" />
    <template v-for="(item, index) in context.filteredItems" :key="keys[index]">
      <slot name="item" :item="item" :index="index" />
    </template>
  </div>
</template>
