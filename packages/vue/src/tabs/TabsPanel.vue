<script setup lang="ts" generic="Value = any">
import { computed, mergeProps, onScopeDispose, useAttrs, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { withGivenLabels } from '../common/name';
import { sameIdentity } from '../common/values';
import { injectTabsRoot, rootStateAttributes } from './root';
import type { TabsPanelProps, TabsPanelState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TabsPanelProps<Value>>(), { keepMounted: false });
defineSlots<{
  default?(scope: { state: TabsPanelState }): unknown;
  element?(scope: ElementSlotProps<TabsPanelState>): unknown;
}>();

const root = injectTabsRoot();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();

const ids = useElementId(element, () => props.id);
const open = computed(() => sameIdentity(root.value, props.value));
const shown = computed(() => open.value || props.keepMounted);
const state = computed<TabsPanelState>(() => ({ ...root.state, hidden: !open.value }));

const unregister = root.addPanel({
  get value() {
    return props.value;
  },
  get id() {
    return ids.id;
  },
  get shown() {
    return shown.value;
  },
});
onScopeDispose(unregister);

// Vue does not patch an element that leaves in a `<Transition>`. A style of the leave then reads
// the side of the new tab.
watch(
  () => root.state.tabActivationDirection,
  (direction) => element.value?.setAttribute('data-activation-direction', direction),
  { flush: 'sync' },
);

defineExpose({ element });

// The attributes of the template with those of the developer, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      role: 'tabpanel',
      id: ids.ownId,
      'aria-labelledby': root.tabId(props.value),
      tabindex: open.value ? 0 : undefined,
      // Vue writes `false` as the attribute `hidden="false"` on an element that is not HTML.
      hidden: open.value ? undefined : true,
      inert: open.value ? undefined : true,
      ...rootStateAttributes(root.state),
    },
    withGivenLabels(attrs),
  );
}
</script>

<template>
  <slot
    v-if="shown && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="shown && as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else-if="shown"
    role="tabpanel"
    :id="ids.ownId"
    :aria-labelledby="root.tabId(value)"
    :tabindex="open ? 0 : undefined"
    :hidden="open ? undefined : true"
    :inert="open ? undefined : true"
    :data-orientation="root.state.orientation"
    :data-activation-direction="root.state.tabActivationDirection"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
