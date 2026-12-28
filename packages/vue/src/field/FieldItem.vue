<script setup lang="ts">
import { computed, inject, provide, shallowReactive, shallowRef, triggerRef, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { register } from '../common/registry';
import { useInDisabledFieldset } from '../fieldset/part';
import { fieldKey, fieldStateAttributes, useGivenControlId, type FieldControl } from './control';
import { fieldPartsKey, injectFieldRoot, joinIds, type FieldLabel } from './root';
import type { FieldItemProps, FieldItemState } from './types';

const props = defineProps<FieldItemProps>();
defineSlots<{
  default?(scope: { state: FieldItemState }): unknown;
  element?(scope: ElementSlotProps<FieldItemState>): unknown;
}>();

const parts = injectFieldRoot('Item');
// The field, or the group that is the control of the field.
const field = inject(fieldKey, null);
const controlId = useId();
const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();
const inDisabledFieldset = useInDisabledFieldset(element);
const control = shallowRef<FieldControl>();
const describers = shallowReactive<{ readonly id: string | undefined; readonly shown: boolean }[]>(
  [],
);
const labels = shallowReactive<FieldLabel[]>([]);
const { givenControlId, setGivenId } = useGivenControlId();

const isDisabled = computed(() => props.disabled || !!field?.disabled || inDisabledFieldset.value);
const state = computed<FieldItemState>(() => ({ ...parts.state, disabled: isDisabled.value }));
const attributes = computed(() => fieldStateAttributes(state.value, isDisabled.value));

// The control in the item has the label, the id and the descriptions of the item.
provide(fieldKey, {
  get disabled() {
    return isDisabled.value;
  },
  get name() {
    return field?.name;
  },
  controlId,
  get hasLabel() {
    return labels.some((label) => label.native);
  },
  setGivenId,
  onIdChange() {
    // `control.id` can read the `id` of the element, which Vue does not track.
    triggerRef(control);
  },
  labelId: undefined,
  get labelledBy() {
    return joinIds(labels.filter((label) => !label.native));
  },
  get describedBy() {
    return [field?.describedBy, joinIds(describers)].filter(Boolean).join(' ') || undefined;
  },
  get state() {
    return state.value;
  },
  setControl(added) {
    givenControlId.value = undefined;
    control.value = added;
    return () => (control.value = undefined);
  },
  watchValue: (read) => field?.watchValue(read),
  onEdit: () => field?.onEdit(),
  onLeave: (left) => field?.onLeave(left),
  onReset: () => field?.onReset(),
});

provide(fieldPartsKey, {
  get state() {
    return state.value;
  },
  get attributes() {
    return attributes.value;
  },
  get controlId() {
    return control.value?.id ?? givenControlId.value?.() ?? controlId;
  },
  get validity() {
    return parts.validity;
  },
  get errors() {
    return parts.errors;
  },
  get formErrors() {
    return parts.formErrors;
  },
  addDescriber: (describer) => register(describers, describer),
  addLabel: (label) => register(labels, label),
  focusControl() {
    control.value?.element.focus();
  },
});

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return attributes.value;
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
    :data-disabled="own(attributes['data-disabled'])"
    :data-valid="attributes['data-valid']"
    :data-invalid="attributes['data-invalid']"
    :data-touched="attributes['data-touched']"
    :data-dirty="attributes['data-dirty']"
    :data-filled="attributes['data-filled']"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
