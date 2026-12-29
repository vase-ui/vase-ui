<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { useCollapsiblePanel } from '../collapsible/panel';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { injectAccordionItem } from './part';
import type { AccordionPanelProps, AccordionPanelState } from './types';

defineOptions({ inheritAttrs: false });

// An absent prop takes the value of the root, so the two Boolean props stay `undefined`.
const props = withDefaults(defineProps<AccordionPanelProps>(), {
  keepMounted: undefined,
  hiddenUntilFound: undefined,
});
defineSlots<{
  default?(scope: { state: AccordionPanelState }): unknown;
  element?(scope: ElementSlotProps<AccordionPanelState>): unknown;
}>();

const item = injectAccordionItem();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const panel = useCollapsiblePanel(item, {
  element,
  id: () => props.id,
  keepMounted: () => props.keepMounted ?? item.keepMounted,
  hiddenUntilFound: () => props.hiddenUntilFound ?? item.hiddenUntilFound,
  variables: ['--accordion-panel-height', '--accordion-panel-width'],
});
const { shown } = panel;

defineExpose({ element });

const givenProps = () => panel.givenProps(withGivenLabels(attrs));

// The attributes of the template with those of the developer, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    panel.ownProps(),
    { role: 'region', 'aria-labelledby': item.triggerId },
    givenProps(),
  );
}
</script>

<template>
  <slot
    v-if="shown && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="item.state"
  />
  <component :is="as" v-else-if="shown && as" v-bind="elementProps()" :ref="setElement">
    <slot :state="item.state" />
  </component>
  <div
    v-else-if="shown"
    :id="panel.ids.ownId"
    :inert="panel.inert()"
    :data-disabled="item.disabled ? '' : undefined"
    role="region"
    :aria-labelledby="item.triggerId"
    :onBeforematch="panel.onBeforematch"
    v-bind="givenProps()"
    :ref="setElement"
  >
    <slot :state="item.state" />
  </div>
</template>
