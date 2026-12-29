<script setup lang="ts">
import { inject, mergeProps, onScopeDispose, useAttrs, useId } from 'vue';
import { useElement } from '../common/element';
import { useElementId } from '../common/id';
import { legendKey } from './root';
import type { FieldsetLegendProps } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<FieldsetLegendProps>();
defineSlots<{
  default?(): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
  }): unknown;
}>();

const generatedId = useId();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLDivElement>();

const root = inject(legendKey, null);
const legend = useElementId(element, () => props.id, root?.firstLegendId ?? generatedId);
if (root) onScopeDispose(root.addLegend(legend));

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps({ id: legend.ownId }, attrs);
}

defineExpose({ element });
</script>

<template>
  <slot v-if="$slots.element" name="element" :props="elementProps()" :elementRef="setElement" />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot />
  </component>
  <div v-else :id="legend.ownId" v-bind="attrs" :ref="setElement">
    <slot />
  </div>
</template>
