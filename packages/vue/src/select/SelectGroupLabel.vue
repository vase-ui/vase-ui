<script setup lang="ts">
import { inject, onScopeDispose, useAttrs } from 'vue';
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

defineExpose({ element });
</script>

<!-- The group has the name, so a screen reader does not read the label a second time. -->
<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="{ id: label.ownId, 'aria-hidden': 'true', ...attrs }"
    :elementRef="setElement"
    :state="state"
  />
  <component
    :is="as"
    v-else-if="as"
    :id="label.ownId"
    aria-hidden="true"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="state" />
  </component>
  <div v-else :id="label.ownId" aria-hidden="true" v-bind="attrs" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
