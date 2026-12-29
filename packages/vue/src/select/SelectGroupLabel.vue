<script setup lang="ts">
import { inject, onScopeDispose } from 'vue';
import { createError } from '../common/createError';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { selectGroupKey } from './root';
import type { SelectGroupLabelProps, SelectGroupLabelState } from './types';

const props = defineProps<SelectGroupLabelProps>();
defineSlots<{
  default?(scope: { state: SelectGroupLabelState }): unknown;
  element?(scope: ElementSlotProps<SelectGroupLabelState>): unknown;
}>();

const group = inject(selectGroupKey, null);
if (!group) {
  throw createError(57);
}
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state: SelectGroupLabelState = {};
const label = useElementId(element, () => props.id);
onScopeDispose(group.addLabel(label));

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
