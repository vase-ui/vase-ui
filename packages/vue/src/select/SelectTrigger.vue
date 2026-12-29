<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useAsTag, useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { controlAttributes, fieldStateOf, givenAttributes, useControlId } from '../field/control';
import { isInPopup } from '../popup/layer';
import { usePopupTrigger, withLastMousedown } from '../popup/trigger';
import { injectSelectRoot } from './root';
import type { SelectTriggerProps, SelectTriggerState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectTriggerProps>(), {
  disabled: false,
  focusableWhenDisabled: false,
});
defineSlots<{
  default?(scope: { state: SelectTriggerState }): unknown;
  element?(scope: ElementSlotProps<SelectTriggerState>): unknown;
}>();

const context = injectSelectRoot('Trigger');
const { root, field } = context;
// The trigger names a label and the messages of a field, which can come after it.
useDeferredServerRender();
const attrs = useAttrs();
const removeTriggerName = context.addTriggerName(attrs);
onScopeDispose(removeTriggerName);
const { element, setElement } = useElement<HTMLElement>();
// A trigger with its own `id` gives it to the field. Else the root gives its `id` to the field.
const triggerId = useControlId(
  givenId(props.id) ? field : null,
  () => props.id,
  () => context.triggerId,
);
const trigger = usePopupTrigger(() => root, {
  element,
  id: () => triggerId.value,
  payload: () => undefined,
  disabled: () => props.disabled || context.disabled,
  focusableWhenDisabled: () => props.focusableWhenDisabled,
  tag: useAsTag(() => props.as, 'button'),
  pressStart: () => true,
  keyClickByKeydown: true,
});

const state = computed<SelectTriggerState>(() => ({
  open: root.open,
  disabled: trigger.button.disabled.value,
  readonly: context.readonly,
  required: context.required,
  placeholder: !context.hasValue,
  value: context.value,
  popupSide: root.open ? context.side.value : null,
  ...fieldStateOf(field),
}));

function onPointerdown(event: PointerEvent) {
  if (trigger.onPointerdown(event) && element.value) {
    context.press.start(event, element.value, { item: 400 });
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  if (root.open) {
    // The trigger can keep the focus of a native label after the open. Its keys go to the list.
    context.focus.onTriggerKeydown(event);
    if (!context.list.onKeydown(event)) context.typeahead.onKeydown(event);
    return;
  }
  if (trigger.button.disabled.value) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!root.request(true, 'list-navigation', event, element.value).isCanceled) {
      context.openEdge.set(event.key === 'ArrowUp' ? 'last' : 'first', event);
    }
    return;
  }
  // A key on a closed native select selects the next option whose text starts with it
  // (test/measurements/select.test.ts).
  if (!context.multiple && !context.readonly && context.typeahead.onKeydown(event)) return;
  trigger.onKeydown(event);
}

function onFocus(event: FocusEvent) {
  context.keep();
  if (!root.open) return;
  // An aligned popup covers the trigger.
  if (context.side.value === 'none') root.request(false, 'none', event);
  // The highlight follows the focus, and the trigger has the focus.
  else if (context.list.highlighted) context.list.highlight(null, 'none');
}

function onBlur(event: FocusEvent) {
  const next = event.relatedTarget as Element | null;
  if (next && isInPopup(context.layer, next)) return;
  // A string of the typeahead ends when the focus leaves the select.
  context.typeahead.reset();
  if (element.value && !trigger.button.disabled.value) field?.onLeave(element.value);
}

const { button } = trigger;
const labelledBy = () => field?.labelId ?? context.labelId;
// The list, else the popup. A popup with a list is no listbox.
const controls = () => (root.open ? (context.listId.value ?? context.popupId.value) : undefined);
// Base UI marks the trigger of an open select as pressed, also after a key open.
const pressed = () => (root.open ? '' : undefined);
// The attributes that only some triggers have, and then those of the developer, with the `mousedown`
// listener of the trigger after theirs. The template does not bind the first ones, because Vue
// compares each bound attribute at every update.
const otherAttributes = (): Record<string, unknown> => ({
  ...(field && { ...controlAttributes(field), 'aria-labelledby': labelledBy() }),
  ...(button.disabled.value && button.focusable() && { 'aria-disabled': 'true' }),
  ...withLastMousedown(givenAttributes(attrs, field), trigger.onMousedown),
});

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  const merged = button.mergeAttributes(
    {
      id: triggerId.value,
      role: 'combobox',
      'aria-haspopup': 'listbox',
      'aria-expanded': root.open ? 'true' : 'false',
      'aria-controls': controls(),
      'aria-labelledby': labelledBy(),
      'aria-readonly': context.readonly ? 'true' : undefined,
      'aria-required': context.required ? 'true' : undefined,
      'data-pressed': pressed(),
      'data-popup-side': state.value.popupSide ?? undefined,
      'data-placeholder': state.value.placeholder ? '' : undefined,
      onClick: trigger.onClick,
      onPointerdown,
      onFocus,
      onBlur,
    },
    otherAttributes(),
  );
  // A key listener of the developer that prevents the default stops the keys of the select.
  return mergeProps(merged, { onKeydown });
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
    :disabled="state.disabled && !button.focusable()"
    type="button"
    :id="triggerId"
    role="combobox"
    aria-haspopup="listbox"
    :aria-expanded="state.open ? 'true' : 'false'"
    :aria-controls="controls()"
    :aria-labelledby="labelledBy()"
    :aria-readonly="state.readonly ? 'true' : undefined"
    :aria-required="state.required ? 'true' : undefined"
    :data-pressed="pressed()"
    :data-popup-side="state.popupSide ?? undefined"
    :data-placeholder="state.placeholder ? '' : undefined"
    :onClick="trigger.onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :onPointerdown="onPointerdown"
    :onFocus="onFocus"
    :onBlur="onBlur"
    v-bind="otherAttributes()"
    :onKeydown="onKeydown"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
