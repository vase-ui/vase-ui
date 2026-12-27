<script setup lang="ts">
import { inject, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { groupKey, injectComboboxRoot } from './root';
import type { ComboboxGroupLabelProps, ComboboxGroupLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<ComboboxGroupLabelProps>();
defineSlots<{
  default?(scope: { state: ComboboxGroupLabelState }): unknown;
  element?(scope: ElementSlotProps<ComboboxGroupLabelState>): unknown;
}>();

injectComboboxRoot('GroupLabel');
const group = inject(groupKey, null);
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const label = useElementId(element, () => props.id);
if (group) onScopeDispose(group.addLabel(label));
const state: ComboboxGroupLabelState = {};

function elementProps() {
  return mergeProps({ id: label.ownId, 'aria-hidden': 'true' }, attrs);
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
