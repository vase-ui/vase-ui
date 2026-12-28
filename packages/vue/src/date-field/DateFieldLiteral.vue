<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { injectDateTimeField, stateAttributes } from '../common/date-time-field/field';
import { useAttributesAfterMount } from '../common/writeAttributes';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { DateFieldLiteralProps, DateFieldLiteralState } from './types';

const props = defineProps<DateFieldLiteralProps>();
defineSlots<{
  element?(scope: ElementSlotProps<DateFieldLiteralState>): unknown;
}>();

const attrs = useAttrs();
const field = injectDateTimeField();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<DateFieldLiteralState>(() => ({ ...field.state, type: props.segment.type }));

useAttributesAfterMount(
  element,
  () => mergeProps(ownProps(), attrs),
  () => props.as,
);

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    // An era and a zone name say something that a screen reader reads.
    'aria-hidden': props.segment.type === 'literal' ? 'true' : undefined,
    ...stateAttributes(field.state),
    'data-type': props.segment.type,
  };
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    {{ segment.text }}
  </component>
  <span
    v-else
    :aria-hidden="own(segment.type === 'literal' ? 'true' : undefined)"
    :data-disabled="field.state.disabled ? '' : undefined"
    :data-valid="field.state.valid === true ? '' : undefined"
    :data-invalid="field.state.valid === false ? '' : undefined"
    :data-touched="field.state.touched ? '' : undefined"
    :data-dirty="field.state.dirty ? '' : undefined"
    :data-filled="field.state.filled ? '' : undefined"
    :data-empty="field.state.empty ? '' : undefined"
    :data-complete="field.state.complete ? '' : undefined"
    :data-readonly="field.state.readonly ? '' : undefined"
    :data-required="field.state.required ? '' : undefined"
    :data-type="segment.type"
    :ref="setElement"
  >
    {{ segment.text }}
  </span>
</template>
