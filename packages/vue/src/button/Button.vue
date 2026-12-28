<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { ButtonProps, ButtonState } from './types';

const props = withDefaults(defineProps<ButtonProps>(), {
  disabled: false,
  focusableWhenDisabled: false,
});
defineSlots<{
  default?(scope: { state: ButtonState }): unknown;
  element?(scope: ElementSlotProps<ButtonState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const {
  disabled: isDisabled,
  focusable,
  stopWhileDisabled,
  mergeAttributes,
} = useButton({
  element,
  tag: useAsTag(() => props.as, 'button'),
  disabled: () => props.disabled,
  focusableWhenDisabled: () => props.focusableWhenDisabled,
  type: 'button',
});
const state = computed<ButtonState>(() => ({ disabled: isDisabled.value }));

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => mergeAttributes({});

defineExpose({ element });
</script>

<!-- A server writes no content in a void element, such as an `<input>` in `as`, and the hydration
reads an empty slot as content. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component
    :is="as"
    v-else-if="as && $slots.default"
    v-bind="own(ownProps())"
    :ref="setElement"
  >
    <slot :state="state" />
  </component>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement" />
  <button
    v-else
    :type="own('button')"
    :disabled="isDisabled && !focusable()"
    :aria-disabled="isDisabled && focusable() ? 'true' : undefined"
    :onClick="stopWhileDisabled"
    :onMousedown="stopWhileDisabled"
    :onMouseup="stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
