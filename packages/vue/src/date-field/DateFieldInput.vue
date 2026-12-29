<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { injectDateTimeField, stateAttributes } from '../common/date-time-field/field';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import DateFieldLiteral from './DateFieldLiteral.vue';
import DateFieldSegment from './DateFieldSegment.vue';
import type { DateFieldInputProps, DateFieldInputSegment, DateFieldInputState } from './types';

defineProps<DateFieldInputProps>();
defineSlots<{
  /**
   * Renders one item of the layout. The default is the `Segment` part for an editable item and the
   * `Literal` part for each other item.
   */
  segment?(scope: { segment: DateFieldInputSegment; index: number }): unknown;
  element?(
    scope: ElementSlotProps<DateFieldInputState> & {
      segments: readonly DateFieldInputSegment[];
    },
  ): unknown;
}>();

const field = injectDateTimeField();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<DateFieldInputState>(() => field.state);

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    ...stateAttributes(field.state),
    // A server with other `Intl` data has other segments and literals.
    'data-allow-mismatch': 'children',
    onMousedown,
  };
}

// A press outside a segment gives the focus to the first empty segment.
function onMousedown(event: MouseEvent) {
  if (event.defaultPrevented || field.state.disabled) return;
  event.preventDefault();
  field.focusEmpty();
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="state"
      :segments="field.segments"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <template v-for="(segment, index) in field.segments" :key="index">
      <slot name="segment" :segment="segment" :index="index">
        <DateFieldSegment v-if="segment.editable" :segment="segment" />
        <DateFieldLiteral v-else :segment="segment" />
      </slot>
    </template>
  </component>
  <div
    v-else
    :data-allow-mismatch="own('children')"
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
    :onMousedown="onMousedown"
    :ref="setElement"
  >
    <template v-for="(segment, index) in field.segments" :key="index">
      <slot name="segment" :segment="segment" :index="index">
        <DateFieldSegment v-if="segment.editable" :segment="segment" />
        <DateFieldLiteral v-else :segment="segment" />
      </slot>
    </template>
  </div>
</template>
