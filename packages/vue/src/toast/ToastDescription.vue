<script setup lang="ts">
import { computed, onScopeDispose, toRaw } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { isRichLabel } from '../common/label';
import { hasContent, useGivenSlot, useLabelContent } from './label';
import { injectToastRoot } from './root';
import type { ToastDescriptionProps, ToastDescriptionState } from './types';

const props = defineProps<ToastDescriptionProps>();
defineSlots<{
  default?(scope: { state: ToastDescriptionState }): unknown;
  element?(scope: ElementSlotProps<ToastDescriptionState>): unknown;
}>();

const root = injectToastRoot('Description');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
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

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ id: ids.ownId, 'data-type': state.value.type });

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="shown && $slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="ids.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="shown && as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </component>
  <p v-else-if="shown" :id="ids.ownId" :data-type="own(state.type)" :ref="setElement">
    <slot :state="state">
      <component :is="toRaw(label)" v-if="isRichLabel(label)" />
      <template v-else>{{ label }}</template>
    </slot>
  </p>
</template>
