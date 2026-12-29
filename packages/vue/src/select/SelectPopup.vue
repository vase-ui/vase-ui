<script setup lang="ts">
import { computed, mergeProps, useAttrs, useId, watch, type CSSProperties } from 'vue';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { styleDisableScrollbar, useStyleDisableScrollbar } from '../common/styles';
import PopupContent from '../popup/PopupContent.vue';
import { usePopupShow } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { scrollEdges } from './alignment';
import { injectSelectPositioner, injectSelectRoot } from './root';
import type { SelectPopupProps, SelectPopupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectPopupProps>(), { finalFocus: undefined });
defineSlots<{
  default?(scope: { state: SelectPopupState }): unknown;
  element?(scope: ElementSlotProps<SelectPopupState>): unknown;
}>();

const context = injectSelectRoot('Popup');
const positioner = injectSelectPositioner('Popup');
const { root, list, typeahead } = context;
// The popup and a list in it name a label of the select or of its field, which can come after them.
useDeferredServerRender();
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();

// An element that mounts while the root is open shows one update after its mount, and renders its
// content in the update after that, so a `<Transition>` runs its enter with no `appear` and a
// mount hook runs in a shown element (test/measurements/select.test.ts). When the popup mounts
// closed, its items mount at once for closed typeahead and value lookup.
const { mounted, entered } = usePopupShow(!root.open);
const shown = computed(() => root.open && mounted.value);

// The content reads only the values that it uses, so a close does not render it.
const state: SelectPopupState = {
  get open() {
    return root.open;
  },
  get side() {
    return positioner.side.value;
  },
  get align() {
    return positioner.align.value;
  },
  get instant() {
    return root.instant as SelectPopupState['instant'];
  },
};

const elementId = computed(() => givenId(props.id) ?? generatedId);
usePopupElement(root, element, props);
watch(
  [element, () => shown.value && entered.value],
  ([popup, isShown], _, onCleanup) => {
    if (!popup || root.popup !== popup) return;
    context.popupShown.value = isShown;
    onCleanup(() => {
      if (!root.popup || root.popup === popup) context.popupShown.value = false;
    });
  },
  { flush: 'post' },
);
watch(
  [element, elementId],
  ([popup, current], _, onCleanup) => {
    if (!popup) return;
    context.popupId.value = current;
    onCleanup(() => {
      if (context.popupId.value === current) context.popupId.value = undefined;
    });
  },
  { flush: 'post' },
);

// The scroll arrows of a list that scrolls, at each open.
watch(
  () => (shown.value && context.placed.value ? context.container() : null),
  (scroller) => {
    if (scroller) context.scrollable.value = scrollEdges(scroller);
  },
  { flush: 'post' },
);

const ownsList = computed(() => !context.listElement.value);
const hidesScrollbar = computed(
  () =>
    ownsList.value &&
    ((context.arrows.value > 0 && root.interaction !== 'touch') ||
      positioner.side.value === 'none'),
);
useStyleDisableScrollbar(() => (hidesScrollbar.value ? element.value : null));

function onKeydown(event: KeyboardEvent) {
  if (!list.onKeydown(event)) typeahead.onKeydown(event);
}

const onScroll = (event: Event) => positioner.onScroll(event.currentTarget as HTMLElement);

/** The attributes of the popup as the list. */
const listProps = computed(() =>
  ownsList.value
    ? {
        role: 'listbox',
        'aria-multiselectable': context.multiple ? ('true' as const) : undefined,
        'aria-readonly': context.readonly ? ('true' as const) : undefined,
        onScroll,
      }
    : { role: 'presentation' },
);

const scrollbarClass = () => (hidesScrollbar.value ? styleDisableScrollbar.className : undefined);

// The margin box of the popup fills the positioner that covers the trigger, and its list scrolls. A
// `Select.List` takes the height that the other children leave. The `hidden` attribute of the
// `element` slot hides a closed popup only with no `display`.
function style(hidden = false): CSSProperties | undefined {
  if (positioner.side.value !== 'none') return undefined;
  return {
    flex: '1',
    minHeight: '0',
    ...(ownsList.value
      ? { position: 'relative', maxHeight: '100%', overflowX: 'hidden', overflowY: 'auto' }
      : !hidden && { display: 'flex', flexDirection: 'column' }),
  };
}

// The attributes of the developer, and then the name of the list.
const givenAndName = () => ({ ...attrs, ...(ownsList.value && context.listName(attrs)) });

// The attributes of the template, for `as` and the `element` slot.
function elementProps(hidden = false) {
  return mergeProps(
    {
      id: elementId.value,
      tabindex: -1,
      ...listProps.value,
      'data-side': state.side,
      'data-align': state.align,
      'data-instant': state.instant,
      inert: root.open ? undefined : true,
      class: scrollbarClass(),
      style: style(hidden),
    },
    givenAndName(),
    // A key listener of the developer that prevents the default stops the keys of the list.
    { onKeydown },
  );
}

defineExpose({ element });
</script>

<!-- The part hides its own element with `v-show`, so a `<Transition>` around the part runs the
enter and the leave of a popup that stays in the DOM. In the `element` slot, `props` has `hidden`
and `inert` while closed. -->
<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="{ ...elementProps(!shown), hidden: shown ? undefined : true }"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-show="shown" v-bind="elementProps()" :ref="setElement">
    <PopupContent v-if="entered"><slot :state="state" /></PopupContent>
  </component>
  <div
    v-else
    v-show="shown"
    :id="elementId"
    tabindex="-1"
    :role="listProps.role"
    :aria-multiselectable="listProps['aria-multiselectable']"
    :aria-readonly="listProps['aria-readonly']"
    :onScroll="listProps.onScroll"
    :data-side="state.side"
    :data-align="state.align"
    :data-instant="state.instant"
    :inert="root.open ? undefined : true"
    :class="scrollbarClass()"
    :style="style()"
    v-bind="givenAndName()"
    :onKeydown="onKeydown"
    :ref="setElement"
  >
    <PopupContent v-if="entered"><slot :state="state" /></PopupContent>
  </div>
</template>
