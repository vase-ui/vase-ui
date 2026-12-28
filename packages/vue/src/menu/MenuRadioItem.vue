<script setup lang="ts" generic="Value = unknown">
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
import { injectRadioGroup } from './radio';
import type { MenuRadioItemProps, MenuRadioItemState } from './types';

const props = withDefaults(defineProps<MenuRadioItemProps<Value>>(), {
  disabled: false,
  closeOnClick: false,
});
defineSlots<{
  default?(scope: { state: MenuRadioItemState }): unknown;
  element?(scope: ElementSlotProps<MenuRadioItemState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const group = injectRadioGroup();
const item = useMenuItem({
  part: 'RadioItem',
  element,
  id: () => props.id,
  label: () => props.label,
  disabled: () => props.disabled || group.disabled,
  tag: useAsTag(() => props.as, 'div'),
  role: 'menuitemradio',
});
const checked = computed(() => Object.is(group.value, props.value));
const { menu, listItem, id: itemId, highlighted, shown, disabled: isDisabled } = item;
const state = computed<MenuRadioItemState>(() => ({
  checked: checked.value,
  disabled: isDisabled.value,
  highlighted: highlighted.value,
}));

function onClick(event: MouseEvent) {
  if (item.button?.stopWhileDisabled(event)) return;
  group.select(props.value, event);
  if (props.closeOnClick) menu.close('item-press', event);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return menuItemAttributes(item, { 'aria-checked': checked.value ? 'true' : 'false', onClick });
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
    :id="itemId"
    :role="own(item.role)"
    :aria-selected="ariaSelected(menu, highlighted)"
    :aria-checked="checked ? 'true' : 'false'"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :hidden="shown ? undefined : true"
    :tabindex="menu.list.tabindex(highlighted)"
    :data-highlighted="highlighted ? '' : undefined"
    :onClick="dynamic(onClick)"
    :onMousedown="dynamic(item.onMousedown)"
    :onMouseup="dynamic(item.button?.stopWhileDisabled)"
    :onPointermove="dynamic(listItem.onPointermove)"
    :onPointerleave="dynamic(listItem.onPointerleave)"
    :onFocus="dynamic(listItem.onFocus)"
    :onKeydown="dynamic(item.onKeydown)"
    :onKeydownCapture="item.button?.onKeyCapture"
    :onKeyupCapture="item.button?.onKeyCapture"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
