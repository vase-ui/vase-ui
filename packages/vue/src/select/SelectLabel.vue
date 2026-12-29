<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { fieldStateAttributes, fieldStateOf } from '../field/control';
import { injectSelectRoot } from './root';
import type { SelectLabelProps, SelectLabelState } from './types';

const props = defineProps<SelectLabelProps>();
defineSlots<{
  default?(scope: { state: SelectLabelState }): unknown;
  element?(scope: ElementSlotProps<SelectLabelState>): unknown;
}>();

const context = injectSelectRoot('Label');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const label = useElementId(element, () => props.id);
onScopeDispose(context.addLabel(label));

const state = computed<SelectLabelState>(() => ({
  disabled: context.disabled,
  ...fieldStateOf(context.field),
}));
const stateAttributes = computed(() => fieldStateAttributes(state.value, state.value.disabled));

// A `<label for>` of a button sends it a `click`, which would open the popup
// (test/measurements/select.test.ts). The label of a native select gives only the focus.
function onClick() {
  (context.root.activeTrigger as HTMLElement | null)?.focus();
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
