<script setup lang="ts">
import { computed, onScopeDispose, toRaw, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { isRichLabel } from '../common/label';
import { hasContent, useGivenSlot, useLabelContent } from './label';
import { injectToastRoot } from './root';
import type { ToastDescriptionProps, ToastDescriptionState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<ToastDescriptionProps>();
defineSlots<{
  default?(scope: { state: ToastDescriptionState }): unknown;
  element?(scope: ElementSlotProps<ToastDescriptionState>): unknown;
}>();

const root = injectToastRoot('Description');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const ids = useElementId(element, () => props.id, root.labelId('description'));
const givenSlot = useGivenSlot();
const label = computed(() => root.toast.description);
const shown = computed(() => !!givenSlot.value || hasContent(label.value));
const { filled, refresh, text } = useLabelContent(element);

const unregister = root.addLabel('description', {
  refresh,
  text,
  get id() {
    return ids.id;
  },
  get shown() {
    return shown.value && (givenSlot.value !== 'element' || filled.value);
  },
});
onScopeDispose(unregister);

const state = computed<ToastDescriptionState>(() => ({ type: root.toast.type }));

defineExpose({ element });
</script>

<template>
  <slot
    v-if="shown && $slots.element"
    name="element"
    :props="{ id: ids.ownId, 'data-type': state.type, ...attrs }"
    :elementRef="setElement"
    :state="state"
  />
  <component
    :is="as"
    v-else-if="shown && as"
    :id="ids.ownId"
    :data-type="state.type"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </component>
  <p v-else-if="shown" :id="ids.ownId" :data-type="state.type" v-bind="attrs" :ref="setElement">
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </p>
</template>
