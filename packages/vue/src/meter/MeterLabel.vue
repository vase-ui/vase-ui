<script setup lang="ts">
import { onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement } from '../common/element';
import { useElementId } from '../common/id';
import { injectMeterRoot } from './root';
import type { MeterLabelProps } from './types';

const props = defineProps<MeterLabelProps>();
defineSlots<{
  default?(): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
  }): unknown;
}>();

const meter = injectMeterRoot('Label');
const { element, setElement } = useElement<HTMLSpanElement>();

// The root writes this id in its server HTML before the label renders.
const label = useElementId(element, () => props.id, meter.labelId);
onScopeDispose(meter.addLabel(label));

// The attributes of the template, for the `element` slot.
const ownProps = () => ({ id: label.ownId });

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="label.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" />
  </MergedProps>
  <component :is="as" v-else-if="as" :id="label.ownId" :ref="setElement">
    <slot />
  </component>
  <span v-else :id="label.ownId" :ref="setElement">
    <slot />
  </span>
</template>
