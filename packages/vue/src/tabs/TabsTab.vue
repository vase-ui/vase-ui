<script setup lang="ts" generic="Value = any">
import { computed, onScopeDispose, useAttrs } from 'vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, type ElementSlotProps } from '../common/element';
import { useIsHydrated } from '../common/hydration';
import { useElementId } from '../common/id';
import { injectTabsList } from './list';
import { injectTabsRoot, rootStateAttributes, type RootTab } from './root';
import type { TabsTabProps, TabsTabState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<TabsTabProps<Value>>();
defineSlots<{
  default?(scope: { state: TabsTabState }): unknown;
  element?(scope: ElementSlotProps<TabsTabState>): unknown;
}>();

const root = injectTabsRoot();
const list = injectTabsList();
const attrs = useAttrs();
const asTag = useAsTag(() => props.as, 'button');
const { element, setElement } = useElement<HTMLElement>();

const ids = useElementId(element, () => props.id);
const active = computed(() => root.value === props.value);
const state = computed<TabsTabState>(() => ({
  ...root.state,
  active: active.value,
  disabled: props.disabled,
}));

const mounted = useIsHydrated();
const tab: RootTab = {
  get value() {
    return props.value;
  },
  get id() {
    return ids.id;
  },
  get disabled() {
    return props.disabled;
  },
  get element() {
    return mounted.value ? element.value : null;
  },
};
onScopeDispose(root.addTab(tab));
const button = useButton({
  element,
  disabled: () => props.disabled,
  focusableWhenDisabled: () => true,
  type: 'button',
  tag: asTag,
});

defineExpose({ element });

function elementProps() {
  return button.mergeAttributes(
    {
      role: 'tab',
      id: ids.ownId,
      'aria-selected': active.value ? 'true' : 'false',
      'aria-controls': root.panelId(props.value),
      tabindex: list.tabStop === tab ? 0 : -1,
      ...rootStateAttributes(root.state),
      onClick,
      onKeydown: (event: KeyboardEvent) => list.onKeydown(event, tab),
      onFocus: () => list.onFocus(tab),
      onBlur: () => list.onBlur(),
    },
    attrs,
  );
}

function onClick(event: MouseEvent) {
  // A click from a script or from an assistive technology moves no focus. The tabs example of the
  // Authoring Practices gives the tab the focus, so the arrow keys continue from it.
  element.value?.focus();
  root.select(props.value, event);
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <button v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </button>
</template>
