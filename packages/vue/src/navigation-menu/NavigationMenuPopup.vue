<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  nextTick,
  onMounted,
  onScopeDispose,
  shallowRef,
  useAttrs,
  watch,
} from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { sizeVariables, usePopupEdge, usePopupSizes } from '../popup/viewport';
import { injectNavigationMenuRoot, injectPositioner, sizesKey } from './root';
import type { NavigationMenuPopupProps, NavigationMenuPopupState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<NavigationMenuPopupProps>();
defineSlots<{
  default?(scope: { state: NavigationMenuPopupState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuPopupState>): unknown;
}>();

const root = injectNavigationMenuRoot('Popup');
const placement = injectPositioner('Popup');
const { popup } = root;
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();

const { entered, shown } = usePopupPart(popup, element);
const state = computed<NavigationMenuPopupState>(() => ({
  open: popup.open,
  side: placement.side.value,
  align: placement.align.value,
  anchorHidden: placement.anchorHidden.value,
}));

usePopupElement(popup, element);

// `v-show` removes `display: none` in the post flush in which `entered` becomes `true`, and the
// content renders in the update after it. The tick waits for that update. In a `disabled` portal,
// the content teleports into the viewport in the update after the mount.
const ready = shallowRef(false);
watch(
  entered,
  (isEntered) => {
    if (isEntered) void nextTick(() => (ready.value = true));
  },
  { immediate: true, flush: 'post' },
);
const sizes = usePopupSizes(() => (popup.open && ready.value ? element.value : null));
const slot = inject(sizesKey, null);
if (slot) {
  onMounted(() => (slot.value = sizes));
  onScopeDispose(() => {
    if (slot.value === sizes) slot.value = null;
  });
}
watch(
  () => root.shown,
  (next, previous) => {
    if (next != null && previous != null) void sizes.resize();
  },
);
watch(
  () => root.shownContent,
  (content, _, onCleanup) => {
    if (!content) return;
    const observer = new MutationObserver(() => void sizes.resize());
    observer.observe(content, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ['hidden'],
    });
    onCleanup(() => observer.disconnect());
  },
  { immediate: true },
);

usePopupEdge(
  () => element.value,
  () => placement.physicalSide.value,
  () => (root.target ? sizes.positioner.value : undefined),
);

const style = () => sizeVariables('popup', sizes.popup.value);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      tabindex: -1,
      'aria-labelledby': root.triggerIdOf(root.shown),
      'data-side': state.value.side,
      'data-align': state.value.align,
      'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
      ...closedAttributes(popup),
      style: style(),
    },
    withGivenLabels(attrs),
  );
}

defineExpose({ element });
</script>

<!-- The `element` slot renders a fragment, which takes no `v-show`. -->
<template>
  <template v-if="$slots.element">
    <slot
      v-if="popup.open || popup.keepMounted"
      name="element"
      :props="elementProps()"
      :elementRef="setElement"
      :state="state"
    />
  </template>
  <component :is="as" v-else-if="as" v-show="shown" v-bind="elementProps()" :ref="setElement">
    <slot v-if="entered" :state="state" />
  </component>
  <nav
    v-else
    v-show="shown"
    tabindex="-1"
    :aria-labelledby="root.triggerIdOf(root.shown)"
    :data-side="state.side"
    :data-align="state.align"
    :data-anchor-hidden="state.anchorHidden ? '' : undefined"
    :hidden="closedHidden(popup)"
    :inert="popup.open ? undefined : true"
    :style="style()"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </nav>
</template>
