<script setup lang="ts">
import { computed, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { injectComboboxRoot, injectPositioner, useTriggerIsControl } from './root';
import type { ComboboxPopupProps, ComboboxPopupState } from './types';

const props = withDefaults(defineProps<ComboboxPopupProps>(), {
  initialFocus: undefined,
  finalFocus: undefined,
});
defineSlots<{
  default?(scope: { state: ComboboxPopupState }): unknown;
  element?(scope: ElementSlotProps<ComboboxPopupState>): unknown;
}>();

const context = injectComboboxRoot('Popup');
const placement = injectPositioner(context, 'Popup');
const { root } = context;
const generatedId = useId();
const elementId = () => givenId(props.id) ?? generatedId;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
// With the trigger as the control, the popup is a dialog, also in a root with no `Input`.
const isDialog = useTriggerIsControl(context);

const { entered, shown } = usePopupPart(root, element);
const state = computed<ComboboxPopupState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  anchorHidden: placement.anchorHidden.value,
  empty: context.empty,
  instant: root.instant as ComboboxPopupState['instant'],
}));

usePopupElement(root, element, props);

// A press on the popup keeps the focus on the input (test/measurements/combobox.test.ts, "a press
// in a popup while a text input has the focus").
function onMousedown(event: MouseEvent) {
  if (event.target === event.currentTarget) event.preventDefault();
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    ...(isDialog.value ? { role: 'dialog', tabindex: -1 } : { role: 'presentation' }),
    id: elementId(),
    'data-side': state.value.side,
    'data-align': state.value.align,
    'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
    'data-empty': state.value.empty ? '' : undefined,
    'data-instant': state.value.instant,
    ...closedAttributes(root),
    onMousedown,
  };
}

defineExpose({ element });
</script>

<!-- A fragment takes no `v-show`, so the `element` slot renders only while the popup is open. -->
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
    :role="own(isDialog ? 'dialog' : 'presentation')"
    :tabindex="isDialog ? -1 : undefined"
    :id="elementId()"
    :data-side="state.side"
    :data-align="state.align"
    :data-anchor-hidden="state.anchorHidden ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :data-instant="state.instant"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :onMousedown="onMousedown"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
