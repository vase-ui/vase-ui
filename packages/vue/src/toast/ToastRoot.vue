<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  shallowRef,
  useAttrs,
  watch,
} from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { contains } from '../common/shadowDom';
import { isComposing } from '../popup/layer';
import { injectToastProvider } from './provider';
import { provideToastRoot, type ToastLabelPart, type ToastRootForParts } from './root';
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
/**
 * The focus is in the root, from the keyboard or from a press. At Tab, Firefox moves the focus
 * before Vue renders a change that a `keydown` listener makes (test/measurements/toast.test.ts).
 * So the press restores the tab stops of the parts before Tab.
 */
const focusWithin = shallowRef(false);
const skipTab = computed(
  () => props.toast.priority === 'high' && !provider.focused && !focusWithin.value,
);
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
  get skipTab() {
    return skipTab.value;
  },
  get focusWithin() {
    return focusWithin.value;
  },
  addLabel(kind, label) {
    const entry = { kind, label };
    labels.value = [...labels.value, entry];
    return () => (labels.value = labels.value.filter((each) => each !== entry));
  },
  measure,
};
provideToastRoot(context);

function text() {
  for (const { label } of labels.value) label.refresh();
  return [lastLabel('title')?.text(), lastLabel('description')?.text()].filter(Boolean).join(' ');
}

// Manager calls in an effect must not subscribe to the props or the element ref.
watch(
  [() => props.toast.id, element],
  ([id, root], _, onCleanup) => {
    onCleanup(provider.addRoot({ id, element: root, text }));
  },
  { immediate: true, flush: 'post' },
);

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
  observer.observe(root.ownerDocument, { childList: true, subtree: true });
});

function setFocusWithin(within: boolean) {
  focusWithin.value = within;
  if (within) provider.dismissAnnouncement(props.toast.id);
}

function onFocusout(event: FocusEvent) {
  if (!contains(element.value, event.relatedTarget as Element | null)) setFocusWithin(false);
}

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

const isText = (value: unknown) => typeof value === 'string' && value.trim() !== '';

function elementProps() {
  const titleId = lastLabel('title')?.id;
  const descriptionId = lastLabel('description')?.id;
  const named = isText(attrs['aria-label']) || isText(attrs['aria-labelledby']);
  const byDescription = !titleId && !named;
  const { height } = props.toast;
  return mergeProps(
    {
      // In browse mode NVDA reads a dialog as one object and skips its description.
      role: 'group',
      tabindex: skipTab.value ? -1 : 0,
      'aria-labelledby': byDescription ? descriptionId : titleId,
      'aria-describedby': byDescription ? undefined : descriptionId,
      inert: props.toast.limited ? '' : undefined,
      'data-expanded': state.value.expanded ? '' : undefined,
      'data-type': state.value.type,
      'data-swiping': state.value.swiping ? '' : undefined,
      'data-swipe-direction': state.value.swipeDirection,
      style: [
        {
          '--toast-index': place.value.index,
          '--toast-offset-y': `${place.value.offsetY}px`,
          '--toast-height': height ? `${height}px` : undefined,
        },
        swipe.style.value,
      ],
      onFocusin: () => setFocusWithin(true),
      onFocusout,
      onKeydown,
      ...swipe.listeners.value,
    },
    attrs,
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
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
