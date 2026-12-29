<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding } from '../common/element';
import { injectMeterRoot } from './root';
import type { MeterIndicatorProps } from './types';

defineProps<MeterIndicatorProps>();
defineSlots<{
  default?(): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
  }): unknown;
}>();

const meter = injectMeterRoot('Indicator');
const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();
const style = computed(() => ({
  insetInlineStart: 0,
  height: 'inherit',
  width: `${meter.percent}%`,
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { style: style.value };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot />
  </component>
  <div v-else :style="style" :ref="setElement">
    <slot />
  </div>
</template>
