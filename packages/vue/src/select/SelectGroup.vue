<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { useGroupLabel } from '../common/registry';
import { selectGroupKey } from './root';
import type { SelectGroupProps, SelectGroupState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<SelectGroupProps>();
defineSlots<{
  default?(scope: { state: SelectGroupState }): unknown;
  element?(scope: ElementSlotProps<SelectGroupState>): unknown;
}>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const state: SelectGroupState = {};
const labelId = useGroupLabel(selectGroupKey);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps({ role: 'group', 'aria-labelledby': labelId.value }, withGivenLabels(attrs));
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
    role="group"
    :aria-labelledby="labelId"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
