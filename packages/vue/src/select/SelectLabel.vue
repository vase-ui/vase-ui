<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { fieldStateAttributes, fieldStateOf } from '../field/control';
import { injectSelectRoot } from './root';
import type { SelectLabelProps, SelectLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<SelectLabelProps>();
defineSlots<{
  default?(scope: { state: SelectLabelState }): unknown;
  element?(scope: ElementSlotProps<SelectLabelState>): unknown;
}>();

const context = injectSelectRoot('Label');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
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
function elementProps() {
  return mergeProps({ id: label.ownId, ...stateAttributes.value, onClick }, attrs);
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
    :id="label.ownId"
    :data-disabled="stateAttributes['data-disabled']"
    :data-valid="stateAttributes['data-valid']"
    :data-invalid="stateAttributes['data-invalid']"
    :data-touched="stateAttributes['data-touched']"
    :data-dirty="stateAttributes['data-dirty']"
    :data-filled="stateAttributes['data-filled']"
    :onClick="onClick"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
