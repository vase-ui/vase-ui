<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs, useId, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { withGivenLabels } from '../common/name';
import { layersAbove } from '../popup/layer';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { sizeVariables, usePopupEdge } from '../popup/viewport';
import PopupContent from '../popup/PopupContent.vue';
import { groupItemsKey } from './filter';
import { injectMenu, injectPositioner } from './root';
import type { MenuPopupProps, MenuPopupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MenuPopupProps>(), { finalFocus: undefined });
defineSlots<{
  default?(scope: { state: MenuPopupState }): unknown;
  element?(scope: ElementSlotProps<MenuPopupState>): unknown;
}>();

const menu = injectMenu('Popup');
const placement = injectPositioner('Popup');
// The items of a submenu in a group of the parent count for the query of the submenu only.
provide(groupItemsKey, null);
const { root } = menu;
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();

const { entered, shown: popupShown } = usePopupPart(root, element);
const shown = computed(() => popupShown.value || menu.childLeaving);
// The content reads only the values that it uses, so a close does not render it.
const state: MenuPopupState = {
  get open() {
    return root.open;
  },
  get side() {
    return placement.side.value;
  },
  get align() {
    return placement.align.value;
  },
  nested: menu.kind === 'submenu',
  get instant() {
    return root.instant;
  },
};

const elementId = computed(() => givenId(props.id) ?? generatedId);

usePopupElement(root, element, props);
watch(
  [element, elementId],
  ([popup, popupId], _, onCleanup) => {
    if (!popup) return;
    menu.ids.popup = popupId;
    onCleanup(() => {
      if (menu.ids.popup === popupId) menu.ids.popup = undefined;
    });
  },
  { flush: 'post' },
);

function onKeydown(event: KeyboardEvent) {
  // A popup with no portal, such as that of a submenu or a dialog, is in this popup, and it takes
  // its own keys.
  const target = event.target as Node;
  if (layersAbove(menu.layer).some(({ root: above }) => above.popup?.contains(target))) return;
  const filter = menu.filter;
  if (filter?.input.value) filter.takeKey(event);
  else menu.onKeydown(event);
}

usePopupEdge(
  () => element.value,
  () => placement.physicalSide.value,
  () => menu.viewport.value?.positioner,
);

const role = () =>
  menu.filter ? 'dialog' : menu.listElement.value ? 'presentation' : ('menu' as const);
const labelledBy = () =>
  role() === 'presentation' ? undefined : root.activeTriggerId || undefined;
const ariaOrientation = () =>
  role() === 'menu' && menu.orientation === 'horizontal' ? 'horizontal' : undefined;
const style = () => sizeVariables('popup', menu.viewport.value?.popup);
const takePointer = (event: PointerEvent) => menu.filter?.takePointer(event);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId.value,
      role: role(),
      tabindex: -1,
      'aria-labelledby': labelledBy(),
      'aria-orientation': ariaOrientation(),
      'data-side': state.side,
      'data-align': state.align,
      'data-nested': state.nested ? '' : undefined,
      'data-instant': root.instant,
      ...closedAttributes(root, menu.childLeaving),
      style: style(),
      onKeydown,
      onPointermove: menu.filter ? takePointer : undefined,
    },
    withGivenLabels(attrs),
  );
}

defineExpose({ element });
</script>

<!-- A fragment takes no `v-show`, so the `element` slot renders only while the popup is open or a
submenu in it leaves. -->
<template>
  <template v-if="$slots.element">
    <slot
      v-if="root.open || root.keepMounted || menu.childLeaving"
      name="element"
      :props="elementProps()"
      :elementRef="setElement"
      :state="state"
    />
  </template>
  <component :is="as" v-else-if="as" v-show="shown" v-bind="elementProps()" :ref="setElement">
    <PopupContent v-if="entered"><slot :state="state" /></PopupContent>
  </component>
  <div
    v-else
    v-show="shown"
    :id="elementId"
    :role="role()"
    tabindex="-1"
    :aria-labelledby="labelledBy()"
    :aria-orientation="ariaOrientation()"
    :data-side="state.side"
    :data-align="state.align"
    :data-nested="state.nested ? '' : undefined"
    :data-instant="root.instant"
    :hidden="closedHidden(root, menu.childLeaving)"
    :inert="root.open ? undefined : true"
    :style="style()"
    :onKeydown="onKeydown"
    :onPointermove="menu.filter ? takePointer : undefined"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <PopupContent v-if="entered"><slot :state="state" /></PopupContent>
  </div>
</template>
