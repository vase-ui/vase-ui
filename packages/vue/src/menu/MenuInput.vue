<script setup lang="ts">
import { computed, shallowRef, useId, watch } from 'vue';
import { useComposition } from '../common/composition';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { injectFilter } from './filter';
import { injectMenu } from './root';
import type { MenuInputProps, MenuInputState } from './types';

const props = withDefaults(defineProps<MenuInputProps>(), { disabled: false });
defineSlots<{
  element?(scope: ElementSlotProps<MenuInputState>): unknown;
}>();

const menu = injectMenu('Input');
const filter = injectFilter(menu, 'Input');
const generatedId = useId();
const { element, setElement } = useElement<HTMLInputElement>();
const own = useOwnBinding();
// A change that a listener cancels renders the input again, and Vue writes the query back.
const revision = shallowRef(0);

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

const { composed, listeners } = useComposition(
  () => filter.query,
  (text, event) => {
    if (!filter.setQuery(text, text === '' ? 'input-clear' : 'input-change', event)) {
      revision.value += 1;
    }
  },
);

// Vapor writes a literal in a template only once. A value of an object comes back when the developer
// removes theirs.
const fixed = {
  type: 'text',
  // Safari fills in contacts, also with `autocomplete="off"`, unless the name contains "search".
  name: 'search',
  // This names no form, so the input belongs to no form: the form around the menu does not have
  // the query, and Enter does not submit it.
  form: '',
  role: 'searchbox',
  inputmode: 'search',
  autocomplete: 'off',
  autocorrect: 'off',
  autocapitalize: 'none',
  spellcheck: 'false',
} as const;
const elementId = () => givenId(props.id) ?? generatedId;
function value() {
  void revision.value;
  return composed.value ?? filter.query;
}
const activeDescendant = () => menu.list.highlighted?.element.id || undefined;

// The attributes of the template, for the `element` slot.
function ownProps() {
  return {
    ...fixed,
    id: elementId(),
    value: value(),
    disabled: props.disabled || menu.disabled,
    'aria-controls': menu.ids.list || undefined,
    'aria-activedescendant': activeDescendant(),
    'data-highlighted': filter.inputHighlighted ? '' : undefined,
    onKeydown: filter.onInputKeydown,
    onFocus: filter.onInputFocus,
    onBlur: filter.onInputBlur,
    ...listeners,
  };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <input
    v-else
    :id="elementId()"
    :type="own(fixed.type)"
    :name="fixed.name"
    :form="fixed.form"
    :role="fixed.role"
    :value="value()"
    :disabled="disabled || menu.disabled"
    :aria-controls="menu.ids.list || undefined"
    :aria-activedescendant="activeDescendant()"
    :inputmode="fixed.inputmode"
    :autocomplete="fixed.autocomplete"
    :autocorrect="fixed.autocorrect"
    :autocapitalize="fixed.autocapitalize"
    :spellcheck="fixed.spellcheck"
    :data-highlighted="filter.inputHighlighted ? '' : undefined"
    :onKeydown="filter.onInputKeydown"
    :onFocus="filter.onInputFocus"
    :onBlur="filter.onInputBlur"
    :onInput="listeners.onInput"
    :onCompositionstart="listeners.onCompositionstart"
    :onCompositionend="listeners.onCompositionend"
    :ref="setElement"
  />
</template>
