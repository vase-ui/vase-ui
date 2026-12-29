<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement } from '../common/element';
import { useElementId } from '../common/id';
import { injectMeterRoot } from './root';
import type { MeterLabelProps } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<MeterLabelProps>();
defineSlots<{
  default?(): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
  }): unknown;
}>();

const meter = injectMeterRoot('Label');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLSpanElement>();

// The root writes this id in its server HTML before the label renders.
const label = useElementId(element, () => props.id, meter.labelId);
onScopeDispose(meter.addLabel(label));

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps({ id: label.ownId }, attrs);
}

defineExpose({ element });
</script>

<template>
  <slot v-if="$slots.element" name="element" :props="elementProps()" :elementRef="setElement" />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot />
  </component>
  <span v-else :id="label.ownId" v-bind="attrs" :ref="setElement">
    <slot />
  </span>
</template>
