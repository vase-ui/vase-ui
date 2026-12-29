<script setup lang="ts">
import { computed, inject, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { fieldKey, fieldStateAttributes, fieldStateOf } from '../field/control';
import { injectComboboxRoot } from './root';
import type { ComboboxLabelProps, ComboboxLabelState } from './types';

const props = defineProps<ComboboxLabelProps>();
defineSlots<{
  default?(scope: { state: ComboboxLabelState }): unknown;
  element?(scope: ElementSlotProps<ComboboxLabelState>): unknown;
}>();

const context = injectComboboxRoot('Label');
const field = inject(fieldKey, null);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const label = useElementId(element, () => props.id);
onScopeDispose(context.setLabel(label));

const state = computed<ComboboxLabelState>(() => ({
  disabled: context.disabled,
  ...fieldStateOf(field),
}));
const stateAttributes = computed(() => fieldStateAttributes(state.value, context.disabled));

// A press on the label moves the focus to the control. A `<label>` would open a popup at a press
// on its button (test/measurements/combobox.test.ts, "a press on a `<label for>` of a button").
function onClick() {
  if (!context.disabled) context.control?.focus();
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { id: label.ownId, ...stateAttributes.value, onClick };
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
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :id="label.ownId"
    :data-disabled="own(stateAttributes['data-disabled'])"
    :data-valid="stateAttributes['data-valid']"
    :data-invalid="stateAttributes['data-invalid']"
    :data-touched="stateAttributes['data-touched']"
    :data-dirty="stateAttributes['data-dirty']"
    :data-filled="stateAttributes['data-filled']"
    :onClick="onClick"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
