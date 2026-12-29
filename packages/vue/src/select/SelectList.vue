<script setup lang="ts">
import { computed, mergeProps, useAttrs, useId, watch, type CSSProperties } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { styleDisableScrollbar, useStyleDisableScrollbar } from '../common/styles';
import PopupContent from '../popup/PopupContent.vue';
import { injectSelectPositioner, injectSelectRoot } from './root';
import type { SelectListProps, SelectListState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<SelectListProps>();
defineSlots<{
  default?(scope: { state: SelectListState }): unknown;
  element?(scope: ElementSlotProps<SelectListState>): unknown;
}>();

const context = injectSelectRoot('List');
const positioner = injectSelectPositioner('List');
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const state: SelectListState = {};

const elementId = computed(() => givenId(props.id) ?? generatedId);
watch(
  [element, elementId],
  ([list, current], _, onCleanup) => {
    if (!list) return;
    context.listElement.value = list;
    context.listId.value = current;
    onCleanup(() => {
      if (context.listElement.value !== list) return;
      context.listElement.value = null;
      context.listId.value = undefined;
    });
  },
  { flush: 'post' },
);

const hidesScrollbar = computed(
  () =>
    (context.arrows.value > 0 && context.root.interaction !== 'touch') ||
    positioner.side.value === 'none',
);
useStyleDisableScrollbar(() => (hidesScrollbar.value ? element.value : null));

const scrollbarClass = () => (hidesScrollbar.value ? styleDisableScrollbar.className : undefined);

// The list scrolls in a popup that covers the trigger, in the height that the other children of the
// popup leave.
const ALIGNED_STYLE: CSSProperties = {
  position: 'relative',
  flex: '1',
  minHeight: '0',
  maxHeight: '100%',
  overflowX: 'hidden',
  overflowY: 'auto',
};
const style = () => (positioner.side.value === 'none' ? ALIGNED_STYLE : undefined);

const onScroll = (event: Event) => positioner.onScroll(event.currentTarget as HTMLElement);

// The attributes of the developer, and then the name of the list.
const givenAndName = () => ({ ...attrs, ...context.listName(attrs) });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId.value,
      role: 'listbox',
      tabindex: -1,
      'aria-multiselectable': context.multiple ? 'true' : undefined,
      'aria-readonly': context.readonly ? 'true' : undefined,
      class: scrollbarClass(),
      style: style(),
      onScroll,
    },
    givenAndName(),
  );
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
    <PopupContent><slot :state="state" /></PopupContent>
  </component>
  <div
    v-else
    :id="elementId"
    role="listbox"
    tabindex="-1"
    :aria-multiselectable="context.multiple ? 'true' : undefined"
    :aria-readonly="context.readonly ? 'true' : undefined"
    :class="scrollbarClass()"
    :style="style()"
    :onScroll="onScroll"
    v-bind="givenAndName()"
    :ref="setElement"
  >
    <PopupContent><slot :state="state" /></PopupContent>
  </div>
</template>
