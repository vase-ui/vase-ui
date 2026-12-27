<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectProgressRoot, statusAttributes } from './root';
import type { ProgressLabelProps, ProgressLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<ProgressLabelProps>();
defineSlots<{
  default?(scope: { state: ProgressLabelState }): unknown;
  element?(scope: ElementSlotProps<ProgressLabelState>): unknown;
}>();

const root = injectProgressRoot('Label');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLSpanElement>();
const label = useElementId(element, () => props.id, root.labelId);
onScopeDispose(root.addLabel(label));

defineExpose({ element });

function elementProps() {
  return mergeProps({ id: label.ownId, ...statusAttributes(root.state) }, attrs);
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="root.state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="root.state" />
  </component>
  <span v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="root.state" />
  </span>
</template>
