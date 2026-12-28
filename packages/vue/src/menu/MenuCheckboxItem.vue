<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { createChangeEventDetails } from '../common/changeEventDetails';
import {
  dynamic,
  useAsTag,
  useElement,
  useOwnBinding,
  type ElementSlotProps,
} from '../common/element';
import { useModel } from '../common/model';
import { ariaSelected, menuItemAttributes, useMenuItem } from './item';
import type { MenuCheckboxItemEmits, MenuCheckboxItemProps, MenuCheckboxItemState } from './types';

const props = withDefaults(defineProps<MenuCheckboxItemProps>(), {
  modelValue: undefined,
  defaultChecked: false,
  disabled: false,
  closeOnClick: false,
});
const emit = defineEmits<MenuCheckboxItemEmits>();
defineSlots<{
  default?(scope: { state: MenuCheckboxItemState }): unknown;
  element?(scope: ElementSlotProps<MenuCheckboxItemState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const checked = useModel(() => props.modelValue, props.defaultChecked);
const item = useMenuItem({
  part: 'CheckboxItem',
  element,
  id: () => props.id,
  label: () => props.label,
  disabled: () => props.disabled,
  tag: useAsTag(() => props.as, 'div'),
  role: 'menuitemcheckbox',
});
const { menu, listItem, id: itemId, highlighted, shown, disabled: isDisabled } = item;
const state = computed<MenuCheckboxItemState>(() => ({
  checked: checked.value.value,
  disabled: isDisabled.value,
  highlighted: highlighted.value,
}));

function onClick(event: MouseEvent) {
  if (item.button?.stopWhileDisabled(event)) return;
  const next = !checked.value.value;
  const details = createChangeEventDetails('item-press' as const, event);
  emit('checkedChange', next, details);
  if (!details.isCanceled) {
    checked.setOwn(next);
    emit('update:modelValue', next);
  }
  if (props.closeOnClick) menu.close('item-press', event);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return menuItemAttributes(item, {
    'aria-checked': checked.value.value ? 'true' : 'false',
    onClick,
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
    :id="itemId"
    :role="own(item.role)"
    :aria-selected="ariaSelected(menu, highlighted)"
    :aria-checked="checked.value.value ? 'true' : 'false'"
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
