<script setup lang="ts">
import { computed, mergeProps, onMounted, shallowRef, useAttrs, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useIsHydrating } from '../common/hydration';
import { observeResize } from '../common/observeResize';
import PrehydrationScript from './PrehydrationScript.vue';
import { injectTabsList } from './list';
import { measureActiveTab, type ActiveTabMeasure } from './measure';
import { script } from './prehydrationScript.min';
import { injectTabsRoot, rootStateAttributes } from './root';
import type { TabsIndicatorProps, TabsIndicatorState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TabsIndicatorProps>(), { renderBeforeHydration: false });
const slots = defineSlots<{
  default?(scope: { state: TabsIndicatorState }): unknown;
  element?(scope: ElementSlotProps<TabsIndicatorState>): unknown;
}>();

const root = injectTabsRoot();
const list = injectTabsList();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const isHydrating = useIsHydrating();
const shown = computed(() => root.value !== null);

// The server HTML and the first client render have no measure.
const measure = shallowRef<ActiveTabMeasure | null>(null);
const shownMeasure = computed(() => {
  const size = measure.value?.size;
  return size && size.width > 0 && size.height > 0 ? measure.value : null;
});
const state = computed<TabsIndicatorState>(() => ({
  ...root.state,
  activeTabPosition: shownMeasure.value?.position ?? null,
  activeTabSize: shownMeasure.value?.size ?? null,
}));
// The script of the server HTML is a function of the indicator. With the `element` slot, the
// script follows the element of the developer.
const prehydrationScript = computed(
  () =>
    `${script}(document.currentScript.${slots.element ? 'previousElementSibling' : 'parentElement'})`,
);

function update() {
  const tab = root.activeTab?.element;
  measure.value = tab && list.element ? measureActiveTab(tab, list.element) : null;
}

onMounted(() => {
  const elements = () => [list.element, ...root.tabs.map((tab) => tab.element)];
  watch([() => root.activeTab?.element, elements, () => root.state.orientation], update, {
    immediate: true,
    flush: 'post',
  });
  watch(elements, (observed, _, onCleanup) => onCleanup(observeResize(observed, update)), {
    immediate: true,
    flush: 'post',
  });
  // A tab that moves with no change of size, such as a tab that a keyed `v-for` moves, gets no
  // callback of the `ResizeObserver`.
  watch(
    () => list.element,
    (listElement, _, onCleanup) => {
      if (!listElement) return;
      const observer = new MutationObserver(update);
      observer.observe(listElement, { childList: true, subtree: true });
      onCleanup(() => observer.disconnect());
    },
    { immediate: true, flush: 'post' },
  );
});

defineExpose({ element });

function measuredStyle({ position, size }: ActiveTabMeasure) {
  return {
    '--active-tab-left': `${position.left}px`,
    '--active-tab-right': `${position.right}px`,
    '--active-tab-top': `${position.top}px`,
    '--active-tab-bottom': `${position.bottom}px`,
    '--active-tab-width': `${size.width}px`,
    '--active-tab-height': `${size.height}px`,
  };
}

// The attributes that the script of the server HTML changes, then those of the developer. The
// hydration writes each attribute that the template names, other than the style, and it writes none
// of the names in a `v-bind`. A `:style` with no value would give `style=""` in the server HTML.
function givenProps() {
  const measured = shownMeasure.value;
  return mergeProps(
    {
      // Vue writes `false` as the attribute `hidden="false"` on an element that is not HTML.
      hidden: measured ? undefined : true,
      'data-allow-mismatch':
        props.renderBeforeHydration && isHydrating.value ? 'style,attribute' : undefined,
      ...(measured && { style: measuredStyle(measured) }),
    },
    attrs,
  );
}

// The attributes of the template with those of the developer, for `as` and the `element` slot.
function elementProps() {
  return mergeProps({ role: 'presentation', ...rootStateAttributes(root.state) }, givenProps());
}
</script>

<template>
  <slot
    v-if="shown && $slots.element && !renderBeforeHydration"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <template v-else-if="shown && $slots.element">
    <slot name="element" :props="elementProps()" :elementRef="setElement" :state="state" />
    <PrehydrationScript :script="prehydrationScript" />
  </template>
  <component :is="as" v-else-if="shown && as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
    <PrehydrationScript v-if="renderBeforeHydration" :script="prehydrationScript" />
  </component>
  <span
    v-else-if="shown"
    role="presentation"
    :data-orientation="root.state.orientation"
    :data-activation-direction="root.state.tabActivationDirection"
    v-bind="givenProps()"
    :ref="setElement"
  >
    <slot :state="state" />
    <PrehydrationScript v-if="renderBeforeHydration" :script="prehydrationScript" />
  </span>
</template>
