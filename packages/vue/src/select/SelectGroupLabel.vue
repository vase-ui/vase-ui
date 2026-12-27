<script setup lang="ts">
import { inject, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { createError } from '../common/createError';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { selectGroupKey } from './root';
import type { SelectGroupLabelProps, SelectGroupLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<SelectGroupLabelProps>();
defineSlots<{
  default?(scope: { state: SelectGroupLabelState }): unknown;
  element?(scope: ElementSlotProps<SelectGroupLabelState>): unknown;
}>();

const group = inject(selectGroupKey, null);
if (!group) {
  throw createError(57);
}
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const state: SelectGroupLabelState = {};
const label = useElementId(element, () => props.id);
onScopeDispose(group.addLabel(label));

function elementProps() {
  // The group has the name, so the label is not read a second time.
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
