<script setup lang="ts" generic="Value = any">
import { computed, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useIsHydrated } from '../common/hydration';
import { useElementId } from '../common/id';
import { sameIdentity } from '../common/values';
import { injectTabsList } from './list';
import { injectTabsRoot, rootStateAttributes, type RootTab } from './root';
import type { TabsTabProps, TabsTabState } from './types';

const props = defineProps<TabsTabProps<Value>>();
defineSlots<{
  default?(scope: { state: TabsTabState }): unknown;
  element?(scope: ElementSlotProps<TabsTabState>): unknown;
}>();

const root = injectTabsRoot();
const list = injectTabsList();
const asTag = useAsTag(() => props.as, 'button');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const ids = useElementId(element, () => props.id);
const active = computed(() => sameIdentity(root.value, props.value));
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

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({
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
  });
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
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="ids.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <button
    v-else
    :aria-disabled="isDisabled && button.focusable() ? 'true' : undefined"
    :disabled="isDisabled && !button.focusable()"
    :type="own('button')"
    :role="own('tab')"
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
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
