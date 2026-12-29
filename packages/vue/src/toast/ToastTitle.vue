<script setup lang="ts">
import { computed, onScopeDispose, toRaw, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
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
const { element, setElement } = useElement<HTMLElement>();
const ids = useElementId(element, () => props.id, root.labelId('title'));
const hasSlot = useHasSlot();
const label = computed(() => root.toast.title);
const shown = computed(() => hasSlot.value || hasContent(label.value));
const { filled, refresh, text } = useLabelContent(element);

const unregister = root.addLabel('title', {
  refresh,
  text,
  get id() {
    return ids.id;
  },
  get shown() {
    return shown.value && (!slots.element || filled.value);
  },
});
onScopeDispose(unregister);

const state = computed<ToastTitleState>(() => ({ type: root.toast.type }));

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
  <h2 v-else-if="shown" :id="ids.ownId" :data-type="state.type" v-bind="attrs" :ref="setElement">
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </h2>
</template>
