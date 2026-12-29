<script setup lang="ts">
import { inject, onScopeDispose, useAttrs } from 'vue';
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
