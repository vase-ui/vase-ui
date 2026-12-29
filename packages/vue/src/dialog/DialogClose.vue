<script setup lang="ts">
import { computed } from 'vue';
import { useButton } from '../common/button';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectDialog } from './root';
import type { DialogCloseProps, DialogCloseState } from './types';

const props = withDefaults(defineProps<DialogCloseProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: DialogCloseState }): unknown;
  element?(scope: ElementSlotProps<DialogCloseState>): unknown;
}>();

const context = injectDialog('Close');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const button = useButton({
  element,
  disabled: () => props.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const state = computed<DialogCloseState>(() => ({ disabled: button.disabled.value }));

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
