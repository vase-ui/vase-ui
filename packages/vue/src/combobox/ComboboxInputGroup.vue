<script setup lang="ts">
import { computed, inject, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { fieldKey, fieldStateAttributes, fieldStateOf } from '../field/control';
import { injectComboboxRoot, pressAroundInput } from './root';
import type { ComboboxInputGroupProps, ComboboxInputGroupState } from './types';

defineProps<ComboboxInputGroupProps>();
defineSlots<{
  default?(scope: { state: ComboboxInputGroupState }): unknown;
  element?(scope: ElementSlotProps<ComboboxInputGroupState>): unknown;
}>();

const context = injectComboboxRoot('InputGroup');
const field = inject(fieldKey, null);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
// The group is inside the layer. The group around the input that is the control is the anchor.
onScopeDispose(context.addInside(() => element.value));
onScopeDispose(context.addInputGroup(() => element.value));

const state = computed<ComboboxInputGroupState>(() => ({
  open: context.root.open,
  disabled: context.disabled,
  readonly: context.readonly,
  popupSide: context.popupSide,
  listEmpty: context.empty,
  placeholder: context.mode !== 'none' && !context.hasValue,
  ...fieldStateOf(field),
}));
const stateAttributes = computed(() => fieldStateAttributes(state.value, context.disabled));

const onMousedown = (event: MouseEvent) => pressAroundInput(context, event);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'group',
    'data-popup-open': context.root.open ? '' : undefined,
    'data-popup-side': context.popupSide ?? undefined,
    'data-list-empty': context.empty ? '' : undefined,
    'data-readonly': context.readonly ? '' : undefined,
    'data-placeholder': state.value.placeholder ? '' : undefined,
    ...stateAttributes.value,
    onMousedown,
  };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :role="own('group')"
    :data-popup-open="context.root.open ? '' : undefined"
    :data-popup-side="context.popupSide ?? undefined"
    :data-list-empty="context.empty ? '' : undefined"
    :data-readonly="context.readonly ? '' : undefined"
    :data-placeholder="state.placeholder ? '' : undefined"
    :data-disabled="stateAttributes['data-disabled']"
    :data-valid="stateAttributes['data-valid']"
    :data-invalid="stateAttributes['data-invalid']"
    :data-touched="stateAttributes['data-touched']"
    :data-dirty="stateAttributes['data-dirty']"
    :data-filled="stateAttributes['data-filled']"
    :onMousedown="onMousedown"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
