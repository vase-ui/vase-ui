<script setup lang="ts">
import { computed, mergeProps, useAttrs, useId, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { withGivenLabels } from '../common/name';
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

/** A press beside the items, such as on the label of a group, keeps the focus in the input. */
function onMousedown(event: MouseEvent) {
  const target = event.target as Element;
  if (menu.filter?.inputFocused && target.closest(CANDIDATES) === element.value) {
    event.preventDefault();
  }
}

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId.value,
      role: 'menu',
      tabindex: -1,
      'aria-labelledby': menu.root.activeTriggerId || undefined,
      'aria-orientation': menu.orientation === 'horizontal' ? 'horizontal' : undefined,
      onMousedown,
    },
    withGivenLabels(attrs),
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
  <div
    v-else
    :id="elementId"
    role="menu"
    tabindex="-1"
    :aria-labelledby="menu.root.activeTriggerId || undefined"
    :aria-orientation="menu.orientation === 'horizontal' ? 'horizontal' : undefined"
    :onMousedown="onMousedown"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
