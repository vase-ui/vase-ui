<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, toRaw, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { isRichLabel } from '../common/label';
import { hasContent, useLabelContent, useHasSlot } from './label';
import { injectToastRoot } from './root';
import type { ToastDescriptionProps, ToastDescriptionState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<ToastDescriptionProps>();
const slots = defineSlots<{
  default?(scope: { state: ToastDescriptionState }): unknown;
  element?(scope: ElementSlotProps<ToastDescriptionState>): unknown;
}>();

const root = injectToastRoot('Description');
const attrs = useAttrs();
const generatedId = root.labelId('description');
const { element, setElement } = useElement<HTMLElement>();
const elementId = computed(() => givenId(props.id) ?? generatedId);
const hasSlot = useHasSlot();
const label = computed(() => root.toast.description);
const shown = computed(() => hasSlot.value || hasContent(label.value));
const { filled, refresh, text } = useLabelContent(element);

const unregister = root.addLabel('description', {
  refresh,
  text,
  get id() {
    return elementId.value;
  },
  get shown() {
    return shown.value && (!slots.element || filled.value);
  },
});
onScopeDispose(unregister);

const state = computed<ToastDescriptionState>(() => ({ type: root.toast.type }));

function elementProps() {
  return mergeProps({ id: elementId.value, 'data-type': state.value.type }, attrs);
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="shown && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="shown && as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </component>
  <p v-else-if="shown" v-bind="elementProps()" :ref="setElement">
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </p>
</template>
