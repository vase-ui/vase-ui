<script setup lang="ts">
import { computed, provide } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectToolbar, toolbarKey } from './item';
import type { ToolbarGroupProps, ToolbarGroupState } from './types';

const props = withDefaults(defineProps<ToolbarGroupProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: ToolbarGroupState }): unknown;
  element?(scope: ElementSlotProps<ToolbarGroupState>): unknown;
}>();

const toolbar = injectToolbar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<ToolbarGroupState>(() => ({
  disabled: toolbar.disabled || props.disabled,
  orientation: toolbar.orientation,
}));

provide(toolbarKey, {
  get orientation() {
    return toolbar.orientation;
  },
  get disabled() {
    return state.value.disabled;
  },
  get tabStop() {
    return toolbar.tabStop;
  },
  addItem: toolbar.addItem,
});

const dataDisabled = () => (state.value.disabled ? '' : undefined);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'group',
    'data-disabled': dataDisabled(),
    'data-orientation': toolbar.orientation,
  };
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
  <div
    v-else
    :role="own('group')"
    :data-disabled="dataDisabled()"
    :data-orientation="toolbar.orientation"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
