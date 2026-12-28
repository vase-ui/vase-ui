<script setup lang="ts">
import { computed, mergeProps, useAttrs, useId } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { withGivenLabels } from '../common/name';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { sizeVariables, usePopupEdge } from '../popup/viewport';
import { injectPopoverRoot, injectPositioner } from './root';
import type { PopoverPopupProps, PopoverPopupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopoverPopupProps>(), {
  initialFocus: undefined,
  finalFocus: undefined,
});
defineSlots<{
  default?(scope: { state: PopoverPopupState }): unknown;
  element?(scope: ElementSlotProps<PopoverPopupState>): unknown;
}>();

const context = injectPopoverRoot('Popup');
const placement = injectPositioner('Popup');
const { root, layer } = context;
const attrs = useAttrs();
const generatedId = useId();
const elementId = () => givenId(props.id) ?? generatedId;
const { element, setElement } = useElement<HTMLElement>();

const { entered, shown } = usePopupPart(root, element);
const state = computed<PopoverPopupState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  instant: root.instant,
}));

usePopupElement(root, element, props);

usePopupEdge(
  () => element.value,
  () => placement.physicalSide.value,
  () => context.viewport.value?.positioner,
);

const ariaModal = () => (layer.rules.hide === 'inert' && root.open ? 'true' : undefined);
const style = () => sizeVariables('popup', context.viewport.value?.popup);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId(),
      role: 'dialog',
      tabindex: -1,
      'aria-labelledby': root.titleId,
      'aria-describedby': root.descriptionId,
      'aria-modal': ariaModal(),
      'data-side': placement.side.value,
      'data-align': placement.align.value,
      'data-instant': root.instant,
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
    role="dialog"
    tabindex="-1"
    :aria-labelledby="root.titleId"
    :aria-describedby="root.descriptionId"
    :aria-modal="ariaModal()"
    :data-side="placement.side.value"
    :data-align="placement.align.value"
    :data-instant="root.instant"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :style="style()"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
