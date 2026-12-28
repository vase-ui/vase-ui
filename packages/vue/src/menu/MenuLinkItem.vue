<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import {
  dynamic,
  useAsTag,
  useElement,
  useOwnBinding,
  type ElementSlotProps,
} from '../common/element';
import { ariaSelected, menuItemAttributes, useMenuItem } from './item';
import type { MenuLinkItemProps, MenuLinkItemState } from './types';

const props = withDefaults(defineProps<MenuLinkItemProps>(), { closeOnClick: false });
defineSlots<{
  default?(scope: { state: MenuLinkItemState }): unknown;
  element?(scope: ElementSlotProps<MenuLinkItemState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const item = useMenuItem({
  part: 'LinkItem',
  element,
  id: () => props.id,
  label: () => props.label,
  disabled: () => false,
  tag: useAsTag(() => props.as, 'a'),
  role: 'menuitem',
  link: true,
});
const { menu, listItem, id: itemId, highlighted, shown } = item;
const state = computed<MenuLinkItemState>(() => ({ highlighted: highlighted.value }));

function onClick(event: MouseEvent) {
  if (props.closeOnClick) menu.close('item-press', event);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return menuItemAttributes(item, { onClick });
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
  <a
    v-else
    :id="itemId"
    :role="own(item.role)"
    :aria-selected="ariaSelected(menu, highlighted)"
    :hidden="shown ? undefined : true"
    :tabindex="menu.list.tabindex(highlighted)"
    :data-highlighted="highlighted ? '' : undefined"
    :onClick="dynamic(onClick)"
    :onMousedown="dynamic(item.onMousedown)"
    :onPointermove="dynamic(listItem.onPointermove)"
    :onPointerleave="dynamic(listItem.onPointerleave)"
    :onFocus="dynamic(listItem.onFocus)"
    :onKeydown="dynamic(item.onKeydown)"
    :onKeyup="dynamic(item.onKeyup)"
    :ref="setElement"
  >
    <slot :state="state" />
  </a>
</template>
