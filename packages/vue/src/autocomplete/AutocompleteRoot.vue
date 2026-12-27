<script setup lang="ts" generic="Item = unknown">
import { useAttrs } from 'vue';
import { useElement } from '../common/element';
import { useComboboxRoot } from '../combobox/root';
import type {
  AutocompleteRootChangeEventDetails,
  AutocompleteRootEmits,
  AutocompleteRootProps,
} from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteRootProps<Item>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: false,
  mode: 'list',
  items: undefined,
  filteredItems: undefined,
  filter: undefined,
  limit: -1,
  grid: false,
  virtualized: false,
  inline: false,
  modal: false,
  highlightItemOnHover: true,
  loopFocus: true,
  openOnInputClick: false,
  autoHighlight: false,
  keepHighlight: false,
  submitOnItemClick: false,
  required: false,
  disabled: false,
  readonly: false,
});
const emit = defineEmits<AutocompleteRootEmits<Item>>();
defineSlots<{ default?(): unknown }>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();

const {
  context,
  close,
  form: formInputs,
} = useComboboxRoot(
  props,
  {
    family: 'Autocomplete',
    mode: 'none',
    get completion() {
      return props.mode;
    },
    value: undefined,
    defaultValue: undefined,
    get text() {
      return props.modelValue;
    },
    get defaultText() {
      return props.defaultValue;
    },
    get keepHighlight() {
      return props.keepHighlight;
    },
    get submitOnItemClick() {
      return props.submitOnItemClick;
    },
    isItemEqualToValue: undefined,
    get itemToStringLabel() {
      return props.itemToStringValue as ((value: unknown) => string) | undefined;
    },
    autocomplete: undefined,
  },
  {
    value: () => {},
    updateValue: () => {},
    text: (text, details) =>
      emit('valueChange', text, details as AutocompleteRootChangeEventDetails),
    updateText: (text) => emit('update:modelValue', text),
    open: (open, details) => emit('openChange', open, details),
    updateOpen: (open) => emit('update:open', open),
    highlight: (value, details) => emit('itemHighlighted', value as Item | undefined, details),
  },
);

const setTextInput = (input: unknown) =>
  (context.textInput.value = input as HTMLInputElement | null);

defineExpose({
  /** Closes the popup with the reason `'imperative-action'`. */
  close,
  element,
  /** The visually hidden text input of the form, while the root renders one. */
  get inputElement() {
    return context.textInput.value;
  },
});
</script>

<template>
  <component :is="as" v-if="as" v-bind="attrs" :ref="setElement">
    <slot />
    <input
      v-for="(text, index) in formInputs.values.value"
      :key="index"
      type="hidden"
      :name="context.name"
      :form="context.form"
      :disabled="context.disabled"
      :value="text"
    />
    <input v-if="formInputs.rendersInputs()" v-bind="formInputs.textProps()" :ref="setTextInput" />
  </component>
  <div v-else v-bind="attrs" :ref="setElement">
    <slot />
    <input
      v-for="(text, index) in formInputs.values.value"
      :key="index"
      type="hidden"
      :name="context.name"
      :form="context.form"
      :disabled="context.disabled"
      :value="text"
    />
    <input v-if="formInputs.rendersInputs()" v-bind="formInputs.textProps()" :ref="setTextInput" />
  </div>
</template>
