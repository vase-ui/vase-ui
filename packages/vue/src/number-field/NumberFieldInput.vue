<script setup lang="ts">
import { mergeProps, onMounted, shallowRef, useAttrs, useId, watch } from 'vue';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useElement, type ElementSlotProps } from '../common/element';
import { submitAtEnter } from '../common/implicitSubmission';
import { platform } from '../common/platform';
import { givenAttributes, useControlId } from '../field/control';
import { injectNumberFieldRoot } from './root';
import type { NumberFieldInputProps, NumberFieldInputState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<NumberFieldInputProps>();
defineSlots<{
  element?(scope: ElementSlotProps<NumberFieldInputState>): unknown;
}>();

const root = injectNumberFieldRoot('Input');
const attrs = useAttrs();
// The label and the messages of the field can come after the input.
useDeferredServerRender();
const generatedId = useId();
const { element, setElement } = useElement<HTMLInputElement>();
const elementId = useControlId(
  root.field,
  () => props.id,
  () => generatedId,
);
// The server cannot know the platform, so the input changes the mode after the mount.
const ios = shallowRef(false);
let composing = false;
let textBeforeComposition = '';

onMounted(() => (ios.value = platform.os.ios));

watch(
  element,
  (el, _, onCleanup) => {
    if (!el) return;
    onCleanup(
      root.setInput({
        element: el,
        get id() {
          return elementId.value;
        },
      }),
    );
  },
  { flush: 'post' },
);

defineExpose({ element });

function onFocus() {
  root.startEdit();
}

function onBlur(event: FocusEvent) {
  root.endEdit(event);
}

// The numeric keyboard of iOS has no decimal key and no minus key.
const inputmode = () => (ios.value ? (root.negative ? 'text' : 'decimal') : 'numeric');
const valueText = () => (root.state.value === null ? undefined : root.state.inputValue);

function ariaInvalid() {
  const { state, min, max } = root;
  const { value } = state;
  const outOfRange =
    value !== null && ((min !== undefined && value < min) || (max !== undefined && value > max));
  return state.valid === false || outOfRange ? 'true' : undefined;
}

// The attributes of the template, for the `element` slot.
function elementProps() {
  const { state, attributes } = root;
  return mergeProps(
    {
      type: 'text',
      role: 'spinbutton',
      id: elementId.value,
      form: root.form,
      value: state.inputValue,
      inputmode: inputmode(),
      autocomplete: 'off',
      spellcheck: 'false',
      // A server and a browser can write a number in other ways.
      'data-allow-mismatch': 'attribute',
      required: state.required,
      readonly: state.readonly,
      disabled: state.disabled,
      'aria-valuenow': state.value ?? undefined,
      'aria-valuetext': valueText(),
      'aria-valuemin': root.min,
      'aria-valuemax': root.max,
      'aria-labelledby': root.field?.labelledBy,
      'aria-invalid': ariaInvalid(),
      'data-valid': attributes['data-valid'],
      'data-touched': attributes['data-touched'],
      'data-dirty': attributes['data-dirty'],
      'data-filled': attributes['data-filled'],
      'data-scrubbing': attributes['data-scrubbing'],
      onBeforeinput,
      onInput,
      onFocus,
      onBlur,
      onWheel,
      onCompositionstart,
      onCompositionend,
    },
    givenAttributes(attrs, root.field),
    // A step and the submit at Enter are default actions of a key, so they come after the listeners
    // of the developer, which can prevent them.
    { onKeydown },
  );
}

/** Shows the text of the field again, after an edit that the field refused. */
function showText(el: HTMLInputElement) {
  el.value = root.state.inputValue;
}

function onBeforeinput(event: InputEvent) {
  const data = event.data ?? event.dataTransfer?.getData('text/plain');
  if (!data) return;
  const el = event.currentTarget as HTMLInputElement;
  const { value, selectionStart, selectionEnd } = el;
  const next =
    value.slice(0, selectionStart ?? value.length) +
    data +
    value.slice(selectionEnd ?? value.length);
  const { text } = root;
  if (
    !text.accepts(next, root.negative) ||
    (event.inputType === 'insertFromPaste'
      ? text.parse(next) === undefined
      : text.hasDuplicates(next))
  ) {
    event.preventDefault();
  }
}

function onInput(event: Event) {
  const el = event.currentTarget as HTMLInputElement;
  if (composing || (event as InputEvent).isComposing) {
    root.holdText(el.value);
    return;
  }
  // A removal, or an edit that the browser did not let the part cancel.
  if (!root.text.accepts(el.value, root.negative)) {
    showText(el);
    return;
  }
  const paste = (event as InputEvent).inputType === 'insertFromPaste';
  root.edit(el.value, paste ? 'input-paste' : 'input-change', event);
}

function onCompositionstart(event: CompositionEvent) {
  composing = true;
  textBeforeComposition = (event.currentTarget as HTMLInputElement).value;
}

// WebKit sends the last `input` of a composition after `compositionend`, and Chromium before it
// (measured), so the part reads the text at `compositionend`.
function onCompositionend(event: CompositionEvent) {
  composing = false;
  const el = event.currentTarget as HTMLInputElement;
  if (root.text.accepts(el.value, root.negative)) {
    root.edit(el.value, 'input-change', event);
  } else {
    root.holdText(textBeforeComposition);
  }
}

function onKeydown(event: KeyboardEvent) {
  // WebKit gives `isComposing` as false on a key of a composition (WebKit bug 165004).
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
  if (event.key === 'Enter') {
    // The hidden input is a second field for the browser (test/measurements/number-field.test.ts).
    submitAtEnter(event, [event.currentTarget as Element, root.hiddenInput]);
    return;
  }
  const { state, min, max } = root;
  if (event.ctrlKey || event.metaKey || state.disabled || state.readonly) return;
  if (event.key === 'Home' || event.key === 'End') {
    const bound = event.key === 'Home' ? min : max;
    if (bound === undefined || event.altKey) return;
    event.preventDefault();
    if (bound !== state.value && root.change(bound, 'keyboard', event)) {
      root.commit(bound, 'keyboard', event);
    }
    return;
  }
  const direction = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
  if (direction === 0) return;
  event.preventDefault();
  const next = root.step(direction, event, 'keyboard', event);
  if (next !== undefined) root.commit(next, 'keyboard', event);
}

function onWheel(event: WheelEvent) {
  const { state } = root;
  if (!root.allowWheelScrub || state.disabled || state.readonly || event.ctrlKey) return;
  if (!(event.currentTarget as Element).matches(':focus')) return;
  // With Shift, a browser can give the wheel on the horizontal axis.
  const vertical = Math.abs(event.deltaY) >= Math.abs(event.deltaX);
  const delta = vertical ? event.deltaY : event.shiftKey ? event.deltaX : 0;
  if (delta === 0) return;
  event.preventDefault();
  const next = root.step(delta < 0 ? 1 : -1, event, 'wheel', event);
  if (next !== undefined) root.commit(next, 'wheel', event);
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="root.state"
  />
  <input
    v-else
    type="text"
    role="spinbutton"
    :id="elementId"
    :form="root.form"
    :value="root.state.inputValue"
    :inputmode="inputmode()"
    autocomplete="off"
    spellcheck="false"
    data-allow-mismatch="attribute"
    :required="root.state.required"
    :readonly="root.state.readonly"
    :disabled="root.state.disabled"
    :aria-valuenow="root.state.value ?? undefined"
    :aria-valuetext="valueText()"
    :aria-valuemin="root.min"
    :aria-valuemax="root.max"
    :aria-labelledby="root.field?.labelledBy"
    :aria-invalid="ariaInvalid()"
    :data-valid="root.attributes['data-valid']"
    :data-touched="root.attributes['data-touched']"
    :data-dirty="root.attributes['data-dirty']"
    :data-filled="root.attributes['data-filled']"
    :data-scrubbing="root.attributes['data-scrubbing']"
    :onBeforeinput="onBeforeinput"
    :onInput="onInput"
    :onFocus="onFocus"
    :onBlur="onBlur"
    :onWheel="onWheel"
    :onCompositionstart="onCompositionstart"
    :onCompositionend="onCompositionend"
    v-bind="givenAttributes(attrs, root.field)"
    :onKeydown="onKeydown"
    :ref="setElement"
  />
</template>
