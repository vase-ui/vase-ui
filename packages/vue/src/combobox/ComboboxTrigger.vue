<script setup lang="ts">
import { computed, inject, mergeProps, onScopeDispose, useAttrs, useId, watch } from 'vue';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useAsTag, useElement, type ElementSlotProps } from '../common/element';
import {
  fieldKey,
  fieldStateAttributes,
  fieldStateOf,
  givenAttributes,
  useControlId,
} from '../field/control';
import { useTextTypeahead } from '../list/typeahead';
import { interactionOf } from '../popup/root';
import { isMouseClick, isVirtualPress, usePopupTrigger } from '../popup/trigger';
import { createComboboxDetails, injectComboboxRoot, useTriggerIsControl } from './root';
import type { ComboboxTriggerProps, ComboboxTriggerState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxTriggerProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: ComboboxTriggerState }): unknown;
  element?(scope: ElementSlotProps<ComboboxTriggerState>): unknown;
}>();

const context = injectComboboxRoot('Trigger');
const field = inject(fieldKey, null);
// The label and the messages of the field can come after the trigger.
useDeferredServerRender();
const attrs = useAttrs();
const removeTriggerName = context.addTriggerName(attrs);
onScopeDispose(removeTriggerName);
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const { root } = context;
const isControl = useTriggerIsControl(context);
const elementId = useControlId(
  isControl.value ? field : null,
  () => props.id,
  () => (isControl.value ? context.controlId : generatedId),
);

const trigger = usePopupTrigger(() => (isControl.value ? root : null), {
  element,
  id: () => elementId.value,
  payload: () => undefined,
  disabled: () => context.disabled || props.disabled,
  tag: useAsTag(() => props.as, 'button'),
  pressStart: () => true,
});
const isDisabled = trigger.button.disabled;

watch(element, (el, _, onCleanup) => onCleanup(context.setTrigger(el)), {
  flush: 'sync',
  immediate: true,
});
// Beside an input, the trigger is inside the layer, and the input is the trigger of the popup.
watch(
  isControl,
  (control, _, onCleanup) => {
    if (!control) onCleanup(context.addInside(() => element.value));
  },
  { immediate: true },
);

const state = computed<ComboboxTriggerState>(() => ({
  open: root.open,
  disabled: isDisabled.value,
  readonly: context.readonly,
  popupSide: context.popupSide,
  listEmpty: context.empty,
  placeholder: context.mode !== 'none' && !context.hasValue,
  ...fieldStateOf(field),
}));

function inputElement() {
  return context.control as HTMLElement | null;
}

// A press of the main mouse button acts at `pointerdown`, so the user can drag to an item.
function onPointerdown(event: PointerEvent) {
  const closedAtPress = !root.open;
  if (isControl.value) trigger.onPointerdown(event);
  if (isDisabled.value || event.pointerType !== 'mouse' || event.button !== 0) return;
  // The `click` of a press of a screen reader acts, as for a key.
  if (isVirtualPress(event)) return;
  if (!isControl.value) pressBesideInput(event);
  if (closedAtPress && element.value) context.press.start(event, element.value, { item: 0 });
}

function onClick(event: MouseEvent) {
  if (isControl.value) trigger.onClick(event);
  else if (!isDisabled.value && !isMouseClick(event)) pressBesideInput(event);
}

function pressBesideInput(event: MouseEvent) {
  context.request(!root.open, 'trigger-press', event);
  // A mouse and a pen move the focus to the input. A touch opens no software keyboard.
  const input = inputElement();
  if (interactionOf(event) !== 'touch') input?.focus({ preventScroll: true });
}

function onMousedown(event: MouseEvent) {
  if (isControl.value) {
    trigger.onMousedown(event);
    return;
  }
  // The input keeps the focus (test/measurements/combobox.test.ts, "a press in a popup while a
  // text input has the focus").
  event.preventDefault();
}

// The typeahead of a closed trigger: a typed character selects the next item whose label starts
// with the typed string.
const typeahead = useTextTypeahead<unknown>({
  texts() {
    // The labels come from `items`, else from the mounted items, or those of the last close.
    const mounted = context.lastItems();
    const values = context.data ? context.dataValues : mounted.map((item) => item.value);
    // A mounted item that is disabled gives no match.
    const disabled = new Set(mounted.filter((item) => item.disabled).map((item) => item.value));
    return values.map((value) => [value, disabled.has(value) ? '' : context.labelOf(value)]);
  },
  current: (values) => values.find((value) => context.isSelected(value)),
  onMatch(value, event) {
    if (!context.isSelected(value)) {
      context.setValue(value, createComboboxDetails('none', event));
    }
  },
});

function onKeydown(event: KeyboardEvent) {
  if (isDisabled.value) return;
  if (event.key === 'Tab' && root.open && isControl.value) {
    context.focus.onTriggerKeydown(event);
    return;
  }
  if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !root.open) {
    event.preventDefault();
    context.openByKey(event);
    return;
  }
  if (isControl.value && context.mode === 'single' && !context.readonly && !root.open) {
    typeahead.onKeydown(event);
  }
}

function onBlur(event: FocusEvent) {
  const to = event.relatedTarget as Element | null;
  if (field && isControl.value && !(to && root.popup?.contains(to))) {
    field.onLeave(event.currentTarget as Element);
  }
}

const fieldAttributes = computed(() => (field ? fieldStateAttributes(field.state) : undefined));
const ariaRequired = () => (isControl.value && context.required ? 'true' : undefined);
const ariaReadonly = () => (isControl.value && context.readonly ? 'true' : undefined);
const ariaInvalid = () => (isControl.value && field?.state.valid === false ? 'true' : undefined);

function controls() {
  if (!root.open) return undefined;
  return isControl.value ? root.popup?.id || undefined : context.listId;
}

// The label of the combobox and the label of the field name the trigger. The labels of the input
// name the button beside it.
function labelledBy() {
  const ids = isControl.value
    ? [context.labelId, field?.labelledBy]
    : [field?.labelId, context.labelId];
  return ids.filter(Boolean).join(' ') || undefined;
}

const given = () => givenAttributes(attrs, isControl.value ? field : null);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  const own = {
    ...fieldAttributes.value,
    // The control says this state in `aria-invalid`.
    ...(isControl.value && {
      'data-invalid': undefined,
      'aria-invalid': ariaInvalid(),
      role: 'combobox',
      'aria-required': ariaRequired(),
      'aria-readonly': ariaReadonly(),
    }),
    tabindex: isControl.value ? 0 : -1,
    'aria-haspopup': isControl.value ? 'dialog' : 'listbox',
    'aria-controls': controls(),
    'aria-labelledby': labelledBy(),
    id: elementId.value,
    'aria-expanded': root.open ? 'true' : 'false',
    'data-popup-side': context.popupSide ?? undefined,
    'data-list-empty': context.empty ? '' : undefined,
    'data-readonly': context.readonly ? '' : undefined,
    'data-required': context.required ? '' : undefined,
    'data-placeholder': state.value.placeholder ? '' : undefined,
    onPointerdown,
    onClick,
    onKeydown,
    onBlur,
  };
  return mergeProps(trigger.button.mergeAttributes(own, given()), { onMousedown });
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
    :disabled="isDisabled"
    type="button"
    :data-valid="fieldAttributes?.['data-valid']"
    :data-invalid="isControl ? undefined : fieldAttributes?.['data-invalid']"
    :data-touched="fieldAttributes?.['data-touched']"
    :data-dirty="fieldAttributes?.['data-dirty']"
    :data-filled="fieldAttributes?.['data-filled']"
    :aria-invalid="ariaInvalid()"
    :role="isControl ? 'combobox' : undefined"
    :tabindex="isControl ? 0 : -1"
    :aria-haspopup="isControl ? 'dialog' : 'listbox'"
    :aria-controls="controls()"
    :aria-required="ariaRequired()"
    :aria-readonly="ariaReadonly()"
    :aria-labelledby="labelledBy()"
    :id="elementId"
    :aria-expanded="state.open ? 'true' : 'false'"
    :data-popup-side="state.popupSide ?? undefined"
    :data-list-empty="state.listEmpty ? '' : undefined"
    :data-readonly="state.readonly ? '' : undefined"
    :data-required="context.required ? '' : undefined"
    :data-placeholder="state.placeholder ? '' : undefined"
    :onMousedown="trigger.button.stopWhileDisabled"
    :onMouseup="trigger.button.stopWhileDisabled"
    :onPointerdown="onPointerdown"
    :onClick="onClick"
    :onKeydown="onKeydown"
    :onBlur="onBlur"
    v-bind="mergeProps(given(), { onMousedown })"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
