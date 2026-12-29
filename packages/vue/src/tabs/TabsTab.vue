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
const { disabled: isDisabled } = button;

const ariaSelected = () => (active.value ? 'true' : 'false');
const tabindex = () => (list.tabStop === tab ? 0 : -1);
const onKeydown = (event: KeyboardEvent) => list.onKeydown(event, tab);
const onFocus = () => list.onFocus(tab);

// The attributes of the template with those of the developer, for `as` and the `element` slot.
function elementProps() {
  return button.mergeAttributes(
    {
      role: 'tab',
      id: ids.ownId,
      'aria-selected': ariaSelected(),
      'aria-controls': root.panelId(props.value),
      tabindex: tabindex(),
      ...rootStateAttributes(root.state),
      onClick,
      onKeydown,
      onFocus,
      onBlur: list.onBlur,
    },
    attrs,
  );
}

function onClick(event: MouseEvent) {
  if (button.stopWhileDisabled(event)) return;
  // A click from a script or from an assistive technology moves no focus. The tabs example of the
  // Authoring Practices gives the tab the focus, so the arrow keys continue from it.
  element.value?.focus();
  root.select(props.value, event);
}

defineExpose({ element });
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
  <button
    v-else
    :aria-disabled="isDisabled && button.focusable() ? 'true' : undefined"
    :disabled="isDisabled && !button.focusable()"
    type="button"
    role="tab"
    :id="ids.ownId"
    :aria-selected="ariaSelected()"
    :aria-controls="root.panelId(value)"
    :tabindex="tabindex()"
    :data-orientation="root.state.orientation"
    :data-activation-direction="root.state.tabActivationDirection"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :onKeydown="onKeydown"
    :onFocus="onFocus"
    :onBlur="list.onBlur"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
