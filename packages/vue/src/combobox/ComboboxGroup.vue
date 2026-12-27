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

function elementProps() {
  return mergeProps(
    { role: context.grid ? 'rowgroup' : 'group', 'aria-labelledby': labelId.value },
    withGivenLabels(attrs),
  );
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
