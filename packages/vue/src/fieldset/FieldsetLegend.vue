<script setup lang="ts">
import { inject, onScopeDispose, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement } from '../common/element';
import { useElementId } from '../common/id';
import { legendKey } from './root';
import type { FieldsetLegendProps } from './types';

const props = defineProps<FieldsetLegendProps>();
defineSlots<{
  default?(): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
  }): unknown;
}>();

const generatedId = useId();
const { element, setElement } = useElement<HTMLDivElement>();

const root = inject(legendKey, null);
const legend = useElementId(element, () => props.id, root?.firstLegendId ?? generatedId);
if (root) onScopeDispose(root.addLegend(legend));

// The attributes of the template, for the `element` slot.
const ownProps = () => ({ id: legend.ownId });

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="legend.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" />
  </MergedProps>
  <component :is="as" v-else-if="as" :id="legend.ownId" :ref="setElement">
    <slot />
  </component>
  <div v-else :id="legend.ownId" :ref="setElement">
    <slot />
  </div>
</template>
