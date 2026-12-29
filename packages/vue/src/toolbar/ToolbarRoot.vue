<script setup lang="ts">
import { computed, provide, shallowReactive, shallowRef } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import {
  byDocumentOrder,
  firstShown,
  isRtl,
  useElement,
  useOwnBinding,
  type ElementSlotProps,
} from '../common/element';
import { focusFirst, keyTargets } from '../common/keys';
import { ownerWindow } from '../common/owner';
import { register } from '../common/registry';
import { toolbarKey, type ToolbarItem } from './item';
import type { ToolbarRootProps, ToolbarRootState } from './types';

const props = withDefaults(defineProps<ToolbarRootProps>(), {
  orientation: 'horizontal',
  disabled: false,
  loopFocus: true,
});
defineSlots<{
  default?(scope: { state: ToolbarRootState }): unknown;
  element?(scope: ElementSlotProps<ToolbarRootState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const items = shallowReactive<ToolbarItem[]>([]);
const focused = shallowRef<HTMLElement>();
const state = computed<ToolbarRootState>(() => ({
  disabled: props.disabled,
  orientation: props.orientation,
}));

// The item that had the focus last, while it can take the focus. Else the first item that CSS shows.
const tabStop = computed(() => {
  const elements = sequence();
  const last = focused.value;
  if (last && elements.includes(last)) return last;
  return firstShown(elements, (item) => item, element.value);
});

provide(toolbarKey, {
  get orientation() {
    return props.orientation;
  },
  get disabled() {
    return props.disabled;
  },
  get tabStop() {
    return tabStop.value;
  },
  addItem: (item) => register(items, item),
});

const dataDisabled = () => (props.disabled ? '' : undefined);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'toolbar',
    'aria-orientation': props.orientation,
    'data-disabled': dataDisabled(),
    onFocusin,
    onKeydownCapture,
    onKeyupCapture: stopAtDisabledItem,
    onClickCapture: stopAtDisabledItem,
    onMousedownCapture: stopAtDisabledItem,
    onPointerdownCapture: stopAtDisabledItem,
  };
}

defineExpose({ element });

// A part in the `element` slot of a toolbar part and a toggle of a group can give one element two
// registrations.
function isItem(target: EventTarget | null) {
  return items.some((item) => item.element === target);
}

function canTakeFocus(element: HTMLElement) {
  return items.every((item) => item.element !== element || item.focusable);
}

function isDisabled(element: HTMLElement) {
  return items.some((item) => item.element === element && item.disabled);
}

/** The items in the document that can take the focus, each one time, in the order of the document. */
function sequence() {
  return [...new Set(items.filter((item) => !item.held).map((item) => item.element))]
    .filter(canTakeFocus)
    .sort(byDocumentOrder);
}

function onFocusin(event: FocusEvent) {
  if (isItem(event.target)) focused.value = event.target as HTMLElement;
}

function onKeydownCapture(event: KeyboardEvent) {
  if (!moveFocus(event)) stopAtDisabledItem(event);
}

function moveFocus(event: KeyboardEvent) {
  const root = element.value;
  const target = event.target as HTMLElement;
  if (!root || !isItem(target) || hasModifier(event) || isComposing(event)) return false;
  if (!isDisabled(target) && keepsKey(target, event.key)) return false;
  const targets = keyTargets(event.key, target, sequence(), {
    orientation: props.orientation,
    rtl: isRtl(root),
    loop: props.loopFocus,
  });
  if (!targets) return false;
  // The key never reaches the control, also at an end of the toolbar.
  event.preventDefault();
  event.stopPropagation();
  const next = focusFirst(targets);
  // Tab selects the text of an input, and `focus()` does not in Chromium and Firefox.
  if (next instanceof ownerWindow(root).HTMLInputElement) next.select();
  return true;
}

// The keys that a disabled item gives to the browser and to a popup around the toolbar.
const PASSING_KEYS = /^(Tab|Escape|F[1-9]|F1[0-2])$/;

// A disabled item gets no press and no key, as a native disabled control. The stop is at the
// target, so the capture listeners of the path still get each event: the dismiss layer of a popup
// decides a press outside in a listener that it adds to the target.
function stopAtDisabledItem(event: Event) {
  const { key } = event as Partial<KeyboardEvent>;
  if (key !== undefined && (hasModifier(event as KeyboardEvent, false) || PASSING_KEYS.test(key))) {
    return;
  }
  const target = event.target as Node;
  if (!items.some((item) => item.disabled && item.element.contains(target))) return;
  event.preventDefault();
  target.addEventListener(
    event.type,
    (dispatched) => {
      if (dispatched === event) dispatched.stopPropagation();
    },
    { capture: true, once: true },
  );
}

function hasModifier(event: KeyboardEvent, withShift = true) {
  return (withShift && event.shiftKey) || event.ctrlKey || event.altKey || event.metaKey;
}

// WebKit sends the keys of a composition with the key code 229 and `isComposing` false
// (https://bugs.webkit.org/show_bug.cgi?id=165004).
function isComposing(event: KeyboardEvent) {
  return event.isComposing || event.keyCode === 229;
}

/** A text control keeps an arrow key that moves its caret or changes its selection. */
function keepsKey(target: HTMLElement, key: string) {
  const window = ownerWindow(target);
  const isInput = target instanceof window.HTMLInputElement;
  if (!isInput && !(target instanceof window.HTMLTextAreaElement)) return false;
  const { selectionStart: start, selectionEnd: end, value } = target;
  // An input of the type `email` or `number` has no selection.
  if (start === null || end === null) return false;
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    if (start !== end) return true;
    const towardEnd = (key === 'ArrowRight') !== isRtl(target);
    return towardEnd ? end < value.length : start > 0;
  }
  // The caret of an input has one line, so an input keeps no vertical key.
  if (isInput) return false;
  return key === 'ArrowUp' ? end > 0 : key === 'ArrowDown' && start < value.length;
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :role="own('toolbar')"
    :aria-orientation="orientation"
    :data-disabled="dataDisabled()"
    :onFocusin="onFocusin"
    :onKeydownCapture="onKeydownCapture"
    :onKeyupCapture="stopAtDisabledItem"
    :onClickCapture="stopAtDisabledItem"
    :onMousedownCapture="stopAtDisabledItem"
    :onPointerdownCapture="stopAtDisabledItem"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
