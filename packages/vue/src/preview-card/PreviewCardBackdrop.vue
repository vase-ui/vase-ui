<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { injectPortal, injectPreviewCardRoot } from './root';
import type { PreviewCardBackdropProps, PreviewCardBackdropState } from './types';

defineProps<PreviewCardBackdropProps>();
defineSlots<{
  default?(scope: { state: PreviewCardBackdropState }): unknown;
  element?(scope: ElementSlotProps<PreviewCardBackdropState>): unknown;
}>();

const { root } = injectPreviewCardRoot('Backdrop');
injectPortal('Backdrop');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const { entered, shown } = usePopupPart(root, element);
const state = computed<PreviewCardBackdropState>(() => ({ open: root.open }));

// The page stays in use under a preview card.
const style = { pointerEvents: 'none' } as const;

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { role: 'presentation', ...closedAttributes(root), style };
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
    :role="own('presentation')"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :style="style"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
