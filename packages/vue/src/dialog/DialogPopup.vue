<script setup lang="ts">
import { computed, mergeProps, useAttrs, useId } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { withGivenLabels } from '../common/name';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { injectDialog, injectDialogPortal } from './root';
import type { DialogPopupProps, DialogPopupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DialogPopupProps>(), {
  initialFocus: undefined,
  finalFocus: undefined,
});
defineSlots<{
  default?(scope: { state: DialogPopupState }): unknown;
  element?(scope: ElementSlotProps<DialogPopupState>): unknown;
}>();

const context = injectDialog('Popup');
injectDialogPortal('Popup', context);
const { root } = context;
const attrs = useAttrs();
const generatedId = useId();
const elementId = () => givenId(props.id) ?? generatedId;
const { element, setElement } = useElement<HTMLElement>();

const { entered, shown } = usePopupPart(root, element);
const state = computed<DialogPopupState>(() => ({
  open: root.open,
  nested: context.nested,
  nestedDialogOpen: context.dialogsAbove > 0,
}));

usePopupElement(root, element, props);
const style = () => ({ '--nested-dialogs': context.dialogsAbove });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId(),
      role: context.role,
      tabindex: -1,
      'aria-labelledby': root.titleId,
      'aria-describedby': root.descriptionId,
      'aria-modal': context.modal === true ? 'true' : undefined,
      'data-nested': context.nested ? '' : undefined,
      'data-nested-dialog-open': state.value.nestedDialogOpen ? '' : undefined,
      ...closedAttributes(root),
      style: style(),
    },
    withGivenLabels(attrs),
  );
}

defineExpose({ element });
</script>

<!-- A fragment takes no `v-show`, so the `element` slot renders only while the popup is open. -->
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
  <div
    v-else
    v-show="shown"
    :id="elementId()"
    :role="context.role"
    tabindex="-1"
    :aria-labelledby="root.titleId"
    :aria-describedby="root.descriptionId"
    :aria-modal="context.modal === true ? 'true' : undefined"
    :data-nested="context.nested ? '' : undefined"
    :data-nested-dialog-open="state.nestedDialogOpen ? '' : undefined"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :style="style()"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
