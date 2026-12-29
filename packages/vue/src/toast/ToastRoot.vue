<script setup lang="ts">
import {
  computed,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onScopeDispose,
  onUnmounted,
  shallowReactive,
  shallowRef,
  useAttrs,
  useId,
  watch,
} from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useIsHydrated } from '../common/hydration';
import { isText, withGivenLabels } from '../common/name';
import { closest } from '../common/shadowDom';
import { isComposing, shadowRootsOf } from '../popup/layer';
import { hasContent } from './label';
import { injectToastProvider } from './provider';
import {
  provideToastRoot,
  type ToastClosePart,
  type ToastLabelPart,
  type ToastRootForParts,
} from './root';
import { useToastSwipe } from './swipe';
import type { SwipeDirection, ToastRootProps, ToastRootState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ToastRootProps>(), {
  swipeDirection: () => ['down', 'right'],
});
defineSlots<{
  default?(scope: { state: ToastRootState }): unknown;
  element?(scope: ElementSlotProps<ToastRootState>): unknown;
}>();

const provider = injectToastProvider('<Toast.Root>');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();

const isOpen = () => provider.toasts.some((toast) => toast.id === props.toast.id);
const place = computed(() => provider.place(props.toast.id));
const swipe = useToastSwipe({
  directions: (): SwipeDirection[] =>
    props.toast.positionerProps?.anchor === undefined ? [props.swipeDirection].flat() : [],
  close: () => provider.close(props.toast.id),
});

type Label = {
  kind: 'title' | 'description';
  label: ToastLabelPart;
};
const labels = shallowRef<Label[]>([]);
const mounted = useIsHydrated();
const ids = { title: useId(), description: useId() };
const lastLabel = (kind: Label['kind']) =>
  labels.value.findLast((entry) => entry.kind === kind && entry.label.shown)?.label;

function measure() {
  const root = element.value;
  if (!root || !isOpen()) return;
  // The natural height, also for a toast that a style gives the height of the front toast.
  const height = root.style.height;
  root.style.height = 'auto';
  const natural = root.offsetHeight;
  root.style.height = height;
  provider.setHeight(props.toast.id, natural);
}
onMounted(measure);

const closes = new Set<ToastClosePart>();
onMounted(() => {
  if (!props.toast.initialFocus) return;
  // A child can change its attributes in a later update of this flush (`popup/focus.ts`).
  void nextTick(() => {
    const root = element.value;
    if (!root || !isOpen() || closest(root, '[inert]')) return;
    const close = [...closes].find((part) => part.element && !part.disabled)?.element;
    provider.takeFocus(
      props.toast.id,
      root.querySelector<HTMLElement>('[autofocus]') ?? close ?? root,
    );
  });
});

const context: ToastRootForParts = {
  get toast() {
    return props.toast;
  },
  get expanded() {
    return provider.expanded;
  },
  get behind() {
    return place.value.index > 0;
  },
  labelId(kind) {
    return labels.value.some((entry) => entry.kind === kind) ? useId() : ids[kind];
  },
  addLabel(kind, label) {
    const entry = { kind, label };
    labels.value = [...labels.value, entry];
    return () => (labels.value = labels.value.filter((each) => each !== entry));
  },
  addClose(close) {
    closes.add(close);
    return () => closes.delete(close);
  },
  measure,
};
provideToastRoot(context);

function text(observer: MutationObserver, root: HTMLElement) {
  for (const { label } of labels.value) label.refresh(observer, root);
  return [lastLabel('title')?.text(), lastLabel('description')?.text()].filter(Boolean).join(' ');
}

const registration = shallowReactive({ id: props.toast.id, element: element.value, text });
onScopeDispose(provider.addRoot(registration));
watch(element, (root) => (registration.element = root), { flush: 'sync' });

// Vue clears the ref before `onUnmounted`.
let unmountedElement: HTMLElement | null = null;
onBeforeUnmount(() => (unmountedElement = element.value));
onUnmounted(() => {
  const root = unmountedElement;
  const { toast } = props;
  if (!root) return;
  // The kept root and its controls keep their tab stops and pointer events during the leave.
  root.inert = true;
  if (isOpen()) return;
  // In a `<TransitionGroup>`, Vue keeps the element for its leave. The element with the classes
  // can be a positioner or an element of the developer around the root.
  const endLeave = provider.addLeaving();
  const removed = () => {
    endLeave();
    if (!provider.toasts.some((each) => each.id === toast.id)) toast.onRemove?.();
  };
  if (!root.isConnected) {
    removed();
    return;
  }
  const observer = new MutationObserver(() => {
    if (root.isConnected) return;
    observer.disconnect();
    removed();
  });
  for (const tree of [...shadowRootsOf(root), root.ownerDocument]) {
    observer.observe(tree, { childList: true, subtree: true });
  }
});

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event) || !isOpen()) return;
  provider.close(props.toast.id);
  // A popup under the toast, such as a modal dialog, stays open (VUE-127).
  event.preventDefault();
  event.stopPropagation();
}

const state = computed<ToastRootState>(() => ({
  expanded: provider.expanded,
  limited: !!props.toast.limited,
  type: props.toast.type,
  swiping: swipe.swiping.value,
  swipeDirection: swipe.direction.value,
}));

function labelId(kind: Label['kind']) {
  // A server writes the group attributes before the labels register.
  if (mounted.value) return lastLabel(kind)?.id;
  return hasContent(props.toast[kind]) ? ids[kind] : undefined;
}

/**
 * The developer names the toast, or removes its name with `null`. A blank `aria-labelledby` names
 * nothing, so the labels name the toast.
 */
function isNamed() {
  const labelledBy = attrs['aria-labelledby'];
  return labelledBy === null || isText(labelledBy);
}
const namedByDescription = () => !labelId('title') && !isNamed() && !isText(attrs['aria-label']);
const describedBy = () => (namedByDescription() ? undefined : labelId('description'));
const labelledBy = () =>
  isNamed()
    ? (attrs['aria-labelledby'] as string | undefined)
    : labelId(namedByDescription() ? 'description' : 'title');

function style() {
  const { index, offsetY } = place.value;
  const { height } = props.toast;
  return [
    {
      '--toast-index': index,
      '--toast-offset-y': `${offsetY}px`,
      '--toast-height': height ? `${height}px` : undefined,
    },
    swipe.style.value,
  ];
}

const onFocusin = () => provider.dismissAnnouncement(props.toast.id);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      // In browse mode NVDA reads a dialog as one object and skips its description.
      role: 'group',
      tabindex: 0,
      'aria-describedby': describedBy(),
      inert: props.toast.limited ? true : undefined,
      'data-expanded': state.value.expanded ? '' : undefined,
      'data-type': state.value.type,
      'data-swiping': state.value.swiping ? '' : undefined,
      'data-swipe-direction': state.value.swipeDirection,
      style: style(),
      onFocusin,
      onKeydown,
      ...swipe.listeners,
    },
    withGivenLabels(attrs),
    // The title wins over an `aria-label`, so this name comes last.
    { 'aria-labelledby': labelledBy() },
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
    <slot :state="state" />
  </component>
  <div
    v-else
    role="group"
    tabindex="0"
    :aria-describedby="describedBy()"
    :inert="toast.limited ? true : undefined"
    :data-expanded="state.expanded ? '' : undefined"
    :data-type="state.type"
    :data-swiping="state.swiping ? '' : undefined"
    :data-swipe-direction="state.swipeDirection"
    :style="style()"
    :onFocusin="onFocusin"
    :onKeydown="onKeydown"
    :onPointerdown="swipe.listeners.onPointerdown"
    :onPointermove="swipe.listeners.onPointermove"
    :onPointerup="swipe.listeners.onPointerup"
    :onPointercancel="swipe.listeners.onPointercancel"
    :onLostpointercapture="swipe.listeners.onLostpointercapture"
    v-bind="withGivenLabels(attrs)"
    :aria-labelledby="labelledBy()"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
