<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import type { ElementSlotProps } from '../common/element';
import { useStepButton } from './button';
import { noSelectStyle } from './root';
import type { NumberFieldDecrementProps, NumberFieldDecrementState } from './types';

const props = withDefaults(defineProps<NumberFieldDecrementProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: NumberFieldDecrementState }): unknown;
  element?(scope: ElementSlotProps<NumberFieldDecrementState>): unknown;
}>();

const {
  root,
  element,
  setElement,
  own,
  ownProps,
  state,
  disabled: isDisabled,
  tabindex,
  stopWhileDisabled,
  hold,
  onClick,
} = useStepButton(-1, props, 'Decrement');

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
    :tabindex="tabindex"
    :disabled="isDisabled"
    :aria-controls="root.inputId"
    :style="noSelectStyle"
    :data-valid="root.attributes['data-valid']"
    :data-invalid="root.attributes['data-invalid']"
    :data-touched="root.attributes['data-touched']"
    :data-dirty="root.attributes['data-dirty']"
    :data-filled="root.attributes['data-filled']"
    :data-readonly="root.attributes['data-readonly']"
    :data-required="root.attributes['data-required']"
    :data-scrubbing="root.attributes['data-scrubbing']"
    :onPointerdown="hold.onPointerdown"
    :onPointerleave="hold.onPointerleave"
    :onPointerenter="hold.onPointerenter"
    :onClick="onClick"
    :onMousedown="stopWhileDisabled"
    :onMouseup="stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
