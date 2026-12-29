<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { backdropStyle, usePopupShow } from '../popup/portal';
import { injectPortal, injectSelectRoot } from './root';
import type { SelectBackdropProps, SelectBackdropState } from './types';

defineProps<SelectBackdropProps>();
defineSlots<{
  default?(scope: { state: SelectBackdropState }): unknown;
  element?(scope: ElementSlotProps<SelectBackdropState>): unknown;
}>();

const { root } = injectSelectRoot('Backdrop');
injectPortal('Backdrop');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
onScopeDispose(root.addLeaving(() => element.value));

// As `Select.Popup`: the element shows one update after an open mount, and its content follows.
const { mounted, entered } = usePopupShow(!root.open);
const shown = computed(() => root.open && mounted.value);
const state = computed<SelectBackdropState>(() => ({ open: root.open }));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'presentation',
    inert: root.open ? undefined : true,
    style: backdropStyle(),
  };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      name="element"
      :props="{ ...merged, hidden: shown ? undefined : true }"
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
    :inert="root.open ? undefined : true"
    :style="backdropStyle()"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
