<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectNumberFieldRoot } from './root';
import type { NumberFieldGroupProps, NumberFieldGroupState } from './types';

defineProps<NumberFieldGroupProps>();
defineSlots<{
  default?(scope: { state: NumberFieldGroupState }): unknown;
  element?(scope: ElementSlotProps<NumberFieldGroupState>): unknown;
}>();

const root = injectNumberFieldRoot('Group');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { role: 'group', ...root.attributes };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="root.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="root.state" />
  </component>
  <div
    v-else
    :role="own('group')"
    :data-disabled="root.attributes['data-disabled']"
    :data-valid="root.attributes['data-valid']"
    :data-invalid="root.attributes['data-invalid']"
    :data-touched="root.attributes['data-touched']"
    :data-dirty="root.attributes['data-dirty']"
    :data-filled="root.attributes['data-filled']"
    :data-readonly="root.attributes['data-readonly']"
    :data-required="root.attributes['data-required']"
    :data-scrubbing="root.attributes['data-scrubbing']"
    :ref="setElement"
  >
    <slot :state="root.state" />
  </div>
</template>
