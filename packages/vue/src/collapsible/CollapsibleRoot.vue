<script setup lang="ts">
import { computed, provide, shallowReactive } from 'vue';
import { createChangeEventDetails } from '../common/changeEventDetails';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useModel } from '../common/model';
import { register } from '../common/registry';
import { collapsibleKey, type CollapsiblePanelEntry } from './part';
import type { CollapsibleRootEmits, CollapsibleRootProps, CollapsibleRootState } from './types';

const props = withDefaults(defineProps<CollapsibleRootProps>(), {
  open: undefined,
  defaultOpen: false,
  disabled: false,
});
const emit = defineEmits<CollapsibleRootEmits>();
defineSlots<{
  default?(scope: { state: CollapsibleRootState }): unknown;
  element?(scope: ElementSlotProps<CollapsibleRootState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const { value: isOpen, setOwn } = useModel(() => props.open, props.defaultOpen);
const panels = shallowReactive<CollapsiblePanelEntry[]>([]);
const state = computed<CollapsibleRootState>(() => ({
  open: isOpen.value,
  disabled: props.disabled,
}));

provide(collapsibleKey, {
  get open() {
    return isOpen.value;
  },
  get disabled() {
    return props.disabled;
  },
  get panelId() {
    return panels[0]?.id;
  },
  request(next, reason, event) {
    const details = createChangeEventDetails(reason, event);
    emit('openChange', next, details);
    if (details.isCanceled) return;
    setOwn(next);
    emit('update:open', next);
  },
  addPanel: (panel) => register(panels, panel),
});

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({
  'data-open': isOpen.value ? '' : undefined,
  'data-disabled': props.disabled ? '' : undefined,
});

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
    :data-open="own(isOpen ? '' : undefined)"
    :data-disabled="disabled ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
