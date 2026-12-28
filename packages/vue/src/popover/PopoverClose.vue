<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import { useButton } from '../common/button';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectPopoverRoot } from './root';
import type { PopoverCloseProps, PopoverCloseState } from './types';

const props = withDefaults(defineProps<PopoverCloseProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: PopoverCloseState }): unknown;
  element?(scope: ElementSlotProps<PopoverCloseState>): unknown;
}>();

const context = injectPopoverRoot('Close');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const button = useButton({
  element,
  disabled: () => props.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const state = computed<PopoverCloseState>(() => ({ disabled: button.disabled.value }));

const unregister = context.addClose();
onScopeDispose(unregister);

function onClick(event: MouseEvent) {
  if (button.stopWhileDisabled(event)) return;
  context.root.request(false, 'close-press', event);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({ onClick });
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
    :type="own('button')"
    :disabled="state.disabled"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
