<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useCollapsiblePanel } from './panel';
import { injectCollapsible } from './part';
import type { CollapsiblePanelProps, CollapsiblePanelState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CollapsiblePanelProps>(), {
  keepMounted: false,
  hiddenUntilFound: false,
});
defineSlots<{
  default?(scope: { state: CollapsiblePanelState }): unknown;
  element?(scope: ElementSlotProps<CollapsiblePanelState>): unknown;
}>();

const collapsible = injectCollapsible();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const panel = useCollapsiblePanel(collapsible, {
  element,
  id: () => props.id,
  keepMounted: () => props.keepMounted,
  hiddenUntilFound: () => props.hiddenUntilFound,
  variables: ['--collapsible-panel-height', '--collapsible-panel-width'],
});
const { shown } = panel;
const state = computed<CollapsiblePanelState>(() => ({
  open: collapsible.open,
  disabled: collapsible.disabled,
}));

defineExpose({ element });

// The attributes of the template with those of the developer, for `as` and the `element` slot.
const elementProps = () => mergeProps(panel.ownProps(), panel.givenProps(attrs));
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
    <slot :state="state" />
  </component>
  <div
    v-else-if="shown"
    :id="panel.ids.ownId"
    :inert="panel.inert()"
    :data-disabled="collapsible.disabled ? '' : undefined"
    :onBeforematch="panel.onBeforematch"
    v-bind="panel.givenProps(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
