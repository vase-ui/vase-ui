<script setup lang="ts">
import { computed, mergeProps, useAttrs, useId } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { injectComboboxRoot, injectPositioner, useTriggerIsControl } from './root';
import type { ComboboxPopupProps, ComboboxPopupState } from './types';

defineOptions({ inheritAttrs: false });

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
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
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

function elementProps() {
  const closed = !root.open;
  return mergeProps(
    {
      ...(isDialog.value ? { role: 'dialog', tabindex: -1 } : { role: 'presentation' }),
      id: givenId(props.id) ?? generatedId,
      'data-side': state.value.side,
      'data-align': state.value.align,
      'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
      'data-empty': state.value.empty ? '' : undefined,
      'data-instant': state.value.instant,
      // Vue writes `false` as the attribute `hidden="false"` on an element that is not HTML.
      hidden: closed && root.keepMounted ? true : undefined,
      inert: closed ? true : undefined,
      // A press on the popup keeps the focus on the input (test/measurements/combobox.test.ts, "a
      // press in a popup while a text input has the focus").
      onMousedown: (event: MouseEvent) => {
        if (event.target === event.currentTarget) event.preventDefault();
      },
    },
    attrs,
  );
}

defineExpose({ element });
</script>

<!-- The `element` slot renders a fragment, which takes no `v-show`. -->
<template>
  <template v-if="$slots.element">
    <slot
      v-if="root.open || root.keepMounted"
      name="element"
      :props="elementProps()"
      :elementRef="setElement"
      :state="state"
    />
  </template>
  <component :is="as" v-else-if="as" v-show="shown" v-bind="elementProps()" :ref="setElement">
    <slot v-if="entered" :state="state" />
  </component>
  <div v-else v-show="shown" v-bind="elementProps()" :ref="setElement">
    <slot v-if="entered" :state="state" />
  </div>
</template>
