<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { useGroupLabel } from '../common/registry';
import { groupKey, injectComboboxRoot } from './root';
import type { ComboboxGroupProps, ComboboxGroupState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<ComboboxGroupProps>();
defineSlots<{
  default?(scope: { state: ComboboxGroupState }): unknown;
  element?(scope: ElementSlotProps<ComboboxGroupState>): unknown;
}>();

const context = injectComboboxRoot('Group');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const labelId = useGroupLabel(groupKey);
const state: ComboboxGroupState = {};

const role = () => (context.grid ? 'rowgroup' : 'group');

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps({ role: role(), 'aria-labelledby': labelId.value }, withGivenLabels(attrs));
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
  <div
    v-else
    :role="role()"
    :aria-labelledby="labelId"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
