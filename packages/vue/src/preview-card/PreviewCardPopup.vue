<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { sizeVariables, usePopupEdge } from '../popup/viewport';
import { injectPositioner, injectPreviewCardRoot } from './root';
import type { PreviewCardPopupProps, PreviewCardPopupState } from './types';

defineProps<PreviewCardPopupProps>();
defineSlots<{
  default?(scope: { state: PreviewCardPopupState }): unknown;
  element?(scope: ElementSlotProps<PreviewCardPopupState>): unknown;
}>();

const context = injectPreviewCardRoot('Popup');
const placement = injectPositioner('Popup');
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const { entered, shown } = usePopupPart(root, element);
const state = computed<PreviewCardPopupState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  instant: root.instant as PreviewCardPopupState['instant'],
}));

usePopupElement(root, element);

usePopupEdge(
  () => element.value,
  () => placement.physicalSide.value,
  () => context.viewport.value?.positioner,
);

// A press on text in the card moves the focus to the card, and not to `<body>`
// (test/measurements/preview-card.test.ts).
const tabindex = -1;
const style = () => sizeVariables('popup', context.viewport.value?.popup);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    tabindex,
    'data-side': placement.side.value,
    'data-align': placement.align.value,
    'data-instant': root.instant,
    ...closedAttributes(root),
    style: style(),
  };
}

defineExpose({ element });
</script>

<!-- The `element` slot renders a fragment, which takes no `v-show`. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      v-if="root.open || root.keepMounted"
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="state"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-show="shown" v-bind="own(ownProps())" :ref="setElement">
    <slot v-if="entered" :state="state" />
  </component>
  <div
    v-else
    v-show="shown"
    :tabindex="own(tabindex)"
    :data-side="placement.side.value"
    :data-align="placement.align.value"
    :data-instant="root.instant"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :style="style()"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
