<script setup lang="ts">
import { inject, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { groupKey, injectComboboxRoot } from './root';
import type { ComboboxGroupLabelProps, ComboboxGroupLabelState } from './types';

const props = defineProps<ComboboxGroupLabelProps>();
defineSlots<{
  default?(scope: { state: ComboboxGroupLabelState }): unknown;
  element?(scope: ElementSlotProps<ComboboxGroupLabelState>): unknown;
}>();

injectComboboxRoot('GroupLabel');
const group = inject(groupKey, null);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const label = useElementId(element, () => props.id);
if (group) onScopeDispose(group.addLabel(label));
const state: ComboboxGroupLabelState = {};

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ id: label.ownId, 'aria-hidden': 'true' });

defineExpose({ element });
</script>

<!-- The group has the name, so a screen reader does not read the label a second time. -->
<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="label.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else :id="label.ownId" :aria-hidden="own('true')" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
