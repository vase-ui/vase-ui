<script setup lang="ts">
import { onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectProgressRoot } from './root';
import type { ProgressLabelProps, ProgressLabelState } from './types';

const props = defineProps<ProgressLabelProps>();
defineSlots<{
  default?(scope: { state: ProgressLabelState }): unknown;
  element?(scope: ElementSlotProps<ProgressLabelState>): unknown;
}>();

const root = injectProgressRoot('Label');
const { element, setElement } = useElement<HTMLSpanElement>();
const own = useOwnBinding();
const label = useElementId(element, () => props.id, root.labelId);
onScopeDispose(root.addLabel(label));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { id: label.ownId, ...root.attributes };
}

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="label.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="root.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="root.state" />
  </component>
  <span
    v-else
    :id="label.ownId"
    :data-indeterminate="own(root.attributes['data-indeterminate'])"
    :data-progressing="root.attributes['data-progressing']"
    :data-complete="root.attributes['data-complete']"
    :ref="setElement"
  >
    <slot :state="root.state" />
  </span>
</template>
