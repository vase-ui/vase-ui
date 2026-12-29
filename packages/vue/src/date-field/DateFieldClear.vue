<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useButton } from '../common/button';
import { injectDateTimeField, stateAttributes } from '../common/date-time-field/field';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { DateFieldClearProps, DateFieldClearState } from './types';

const props = defineProps<DateFieldClearProps>();
defineSlots<{
  default?(scope: { state: DateFieldClearState }): unknown;
  element?(scope: ElementSlotProps<DateFieldClearState>): unknown;
}>();

const field = injectDateTimeField();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const button = useButton({
  element,
  disabled: () =>
    props.disabled || field.state.disabled || field.state.readonly || field.state.empty,
  tag: useAsTag(() => props.as, 'button'),
  type: 'button',
});
const state = computed<DateFieldClearState>(() => ({
  ...field.state,
  disabled: button.disabled.value,
}));

function onClick(event: MouseEvent) {
  if (!button.stopWhileDisabled(event)) field.clear(event);
}

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({
    // CSS has `:disabled`.
    ...stateAttributes(field.state),
    'data-disabled': undefined,
    onClick,
  });
}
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
    :disabled="state.disabled"
    :type="own('button')"
    :data-valid="field.state.valid === true ? '' : undefined"
    :data-invalid="field.state.valid === false ? '' : undefined"
    :data-touched="field.state.touched ? '' : undefined"
    :data-dirty="field.state.dirty ? '' : undefined"
    :data-filled="field.state.filled ? '' : undefined"
    :data-empty="field.state.empty ? '' : undefined"
    :data-complete="field.state.complete ? '' : undefined"
    :data-readonly="field.state.readonly ? '' : undefined"
    :data-required="field.state.required ? '' : undefined"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
