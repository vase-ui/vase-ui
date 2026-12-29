<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import { useButton } from '../common/button';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useToastControl } from './label';
import { injectToastProvider } from './provider';
import { injectToastRoot } from './root';
import type { ToastCloseProps, ToastCloseState } from './types';

const props = withDefaults(defineProps<ToastCloseProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: ToastCloseState }): unknown;
  element?(scope: ElementSlotProps<ToastCloseState>): unknown;
}>();

const provider = injectToastProvider('<Toast.Close>');
const root = injectToastRoot('Close');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
useToastControl(element);
const {
  disabled: isDisabled,
  stopWhileDisabled,
  mergeAttributes,
} = useButton({
  element,
  disabled: () => props.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
onScopeDispose(
  root.addClose({
    get element() {
      return element.value;
    },
    get disabled() {
      return isDisabled.value;
    },
  }),
);

const state = computed<ToastCloseState>(() => ({ type: root.toast.type }));

function onClick(event: MouseEvent) {
  if (stopWhileDisabled(event)) return;
  provider.close(root.toast.id);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return mergeAttributes({ 'data-type': state.value.type, onClick });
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
    :disabled="isDisabled"
    :type="own('button')"
    :data-type="state.type"
    :onClick="onClick"
    :onMousedown="stopWhileDisabled"
    :onMouseup="stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
