<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectProgressRoot } from './root';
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

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps({ id: label.ownId, ...root.attributes }, attrs);
}

defineExpose({ element });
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
  <span
    v-else
    :id="label.ownId"
    :data-indeterminate="root.attributes['data-indeterminate']"
    :data-progressing="root.attributes['data-progressing']"
    :data-complete="root.attributes['data-complete']"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="root.state" />
  </span>
</template>
