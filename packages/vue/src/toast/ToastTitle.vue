<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, toRaw, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { isRichLabel } from '../common/label';
import { hasContent, useLabelContent, useHasSlot } from './label';
import { injectToastRoot } from './root';
import type { ToastTitleProps, ToastTitleState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<ToastTitleProps>();
const slots = defineSlots<{
  default?(scope: { state: ToastTitleState }): unknown;
  element?(scope: ElementSlotProps<ToastTitleState>): unknown;
}>();

const root = injectToastRoot('Title');
const attrs = useAttrs();
const generatedId = root.labelId('title');
const { element, setElement } = useElement<HTMLElement>();
const elementId = computed(() => givenId(props.id) ?? generatedId);
const hasSlot = useHasSlot();
const label = computed(() => root.toast.title);
const shown = computed(() => hasSlot.value || hasContent(label.value));
const { filled, refresh, text } = useLabelContent(element);

const unregister = root.addLabel('title', {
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

const state = computed<ToastTitleState>(() => ({ type: root.toast.type }));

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
  <h2 v-else-if="shown" v-bind="elementProps()" :ref="setElement">
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </h2>
</template>
