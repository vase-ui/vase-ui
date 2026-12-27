<script setup lang="ts">
import { computed, mergeProps, useAttrs, useId, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { CANDIDATES } from '../common/tabbable';
import { injectMenu } from './root';
import type { MenuListProps, MenuListState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<MenuListProps>();
defineSlots<{
  default?(scope: { state: MenuListState }): unknown;
  element?(scope: ElementSlotProps<MenuListState>): unknown;
}>();

const menu = injectMenu('List');
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const state = computed<MenuListState>(() => ({}));

const elementId = computed(() => givenId(props.id) ?? generatedId);

watch(
  element,
  (list, _, onCleanup) => {
    if (!list) return;
    menu.listElement.value = list;
    onCleanup(() => {
      if (menu.listElement.value === list) menu.listElement.value = null;
    });
  },
  { flush: 'post' },
);
watch(
  [element, elementId],
  ([list, listId], _, onCleanup) => {
    if (!list) return;
    menu.ids.list = listId;
    onCleanup(() => {
      if (menu.ids.list === listId) menu.ids.list = undefined;
    });
  },
  { flush: 'post' },
);

/** Keeps the focus on the input at a press that gives it to the list. */
function onMousedown(event: MouseEvent) {
  const focusable = (event.target as Element).closest(CANDIDATES);
  if (menu.list.virtual && focusable === event.currentTarget) event.preventDefault();
}

function elementProps() {
  const named = 'aria-label' in attrs || 'aria-labelledby' in attrs;
  return mergeProps(
    {
      id: elementId.value,
      role: 'menu',
      tabindex: -1,
      'aria-labelledby': named ? undefined : menu.root.activeTriggerId || undefined,
      'aria-orientation': menu.orientation === 'horizontal' ? 'horizontal' : undefined,
      onMousedown,
    },
    attrs,
  );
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
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
