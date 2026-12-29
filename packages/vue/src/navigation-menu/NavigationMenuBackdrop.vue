<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { backdropAttributes, backdropStyle, closedHidden, usePopupPart } from '../popup/portal';
import { injectNavigationMenuRoot, injectPortal } from './root';
import type { NavigationMenuBackdropProps, NavigationMenuBackdropState } from './types';

defineProps<NavigationMenuBackdropProps>();
defineSlots<{
  default?(scope: { state: NavigationMenuBackdropState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuBackdropState>): unknown;
}>();

const { popup: root } = injectNavigationMenuRoot('Backdrop');
injectPortal('Backdrop');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const { entered, shown } = usePopupPart(root, element);
const state = computed<NavigationMenuBackdropState>(() => ({ open: root.open }));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return backdropAttributes(root, root.reason === 'trigger-hover');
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
    :style="backdropStyle(root.reason === 'trigger-hover')"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
