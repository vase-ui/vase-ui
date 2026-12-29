<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectToolbar, useToolbarItem } from './item';
import type { ToolbarButtonProps, ToolbarButtonState } from './types';

const props = withDefaults(defineProps<ToolbarButtonProps>(), {
  disabled: false,
  focusableWhenDisabled: true,
});
defineSlots<{
  default?(scope: { state: ToolbarButtonState }): unknown;
  element?(scope: ElementSlotProps<ToolbarButtonState>): unknown;
}>();

const toolbar = injectToolbar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const {
  disabled: isDisabled,
  focusable,
  stopWhileDisabled,
  mergeAttributes,
} = useButton({
  element,
  disabled: () => toolbar.disabled || props.disabled,
  focusableWhenDisabled: () => props.focusableWhenDisabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const tabindex = useToolbarItem(toolbar, element, {
  disabled: () => isDisabled.value,
  focusable: () => !isDisabled.value || props.focusableWhenDisabled,
});
const state = computed<ToolbarButtonState>(() => ({
  disabled: isDisabled.value,
  focusable: props.focusableWhenDisabled,
  orientation: toolbar.orientation,
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  const { orientation } = toolbar;
  return mergeAttributes(
    tabindex.value === undefined
      ? { 'data-orientation': orientation }
      : { 'data-orientation': orientation, tabindex: tabindex.value },
  );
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
  <button
    v-else
    :disabled="isDisabled && !focusable()"
    :aria-disabled="isDisabled && focusable() ? 'true' : undefined"
    :type="own('button')"
    :data-orientation="toolbar.orientation"
    :tabindex="tabindex"
    :onClick="stopWhileDisabled"
    :onMousedown="stopWhileDisabled"
    :onMouseup="stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
