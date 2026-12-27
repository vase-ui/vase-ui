<script setup lang="ts">
import { computed, mergeProps, shallowRef, useAttrs, useId, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { injectFilter } from './filter';
import { injectMenu } from './root';
import type { MenuInputProps, MenuInputState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MenuInputProps>(), { disabled: false });
defineSlots<{
  element?(scope: ElementSlotProps<MenuInputState>): unknown;
}>();

const menu = injectMenu('Input');
const filter = injectFilter(menu, 'Input');
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLInputElement>();
// A change that a listener cancels renders the input again, and Vue writes the query back.
const revision = shallowRef(0);
let composing = false;

watch(
  element,
  (input, _, onCleanup) => {
    if (!input) return;
    filter.input.value = input;
    onCleanup(() => {
      if (filter.input.value !== input) return;
      filter.input.value = null;
      // Only Chromium sends `blur` when Vue removes the focused input
      // (test/measurements/field.test.ts).
      filter.onInputBlur();
    });
  },
  { flush: 'post' },
);

const state = computed<MenuInputState>(() => ({ highlighted: filter.inputHighlighted }));

function commit(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  if (!filter.setQuery(value, value === '' ? 'input-clear' : 'input-change', event)) {
    revision.value += 1;
  }
}

function elementProps() {
  void revision.value;
  const controlled = menu.ids.list;
  return mergeProps(
    {
      id: givenId(props.id) ?? generatedId,
      type: 'text',
      // Safari fills in contacts, also with `autocomplete="off"`, unless the name contains "search".
      name: 'search',
      // This names no form, so the input belongs to no form: the form around the menu does not have
      // the query, and Enter does not submit it.
      form: '',
      role: 'searchbox',
      value: filter.query,
      disabled: props.disabled || menu.disabled ? '' : undefined,
      'aria-controls': controlled || undefined,
      'aria-activedescendant': menu.list.highlighted?.element.id || undefined,
      inputmode: 'search',
      autocomplete: 'off',
      autocorrect: 'off',
      autocapitalize: 'none',
      spellcheck: 'false',
      'data-highlighted': filter.inputHighlighted ? '' : undefined,
      onKeydown: filter.onInputKeydown,
      onFocus: filter.onInputFocus,
      onBlur: filter.onInputBlur,
      onInput(event: Event) {
        // The query is the text before a composition until it ends.
        if (!composing) commit(event);
      },
      onCompositionstart() {
        composing = true;
      },
      onCompositionend(event: CompositionEvent) {
        composing = false;
        commit(event);
      },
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
  <input v-else v-bind="elementProps()" :ref="setElement" />
</template>
