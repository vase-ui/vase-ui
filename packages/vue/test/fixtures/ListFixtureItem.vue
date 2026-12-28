<script setup lang="ts">
import { inject, mergeProps, shallowRef, watch } from 'vue';
import { listItemAttributes, useListItem, type List } from '../../src/list/list';

const props = defineProps<{
  itemKey: string;
  text?: string | undefined;
  disabled?: boolean;
  native?: boolean;
  hidden?: boolean;
  /** The item has `visibility: hidden`. */
  invisible?: boolean;
  link?: boolean;
  /** The item renders no element. */
  absent?: boolean;
}>();
const list = inject<List>('list')!;
const element = shallowRef<HTMLElement | null>(null);
const item = useListItem(list, element, {
  label: () => undefined,
  disabled: () => !!props.disabled && !props.native,
});
const highlightNotice = inject<(() => void) | undefined>('highlightNotice');
if (highlightNotice) watch(item.highlighted, () => {}, { onTrigger: highlightNotice });
const setElement = (el: unknown) => (element.value = el as HTMLElement | null);
</script>

<template>
  <template v-if="absent" />
  <button
    v-else-if="native"
    v-bind="mergeProps(listItemAttributes(list, item), { 'data-key': itemKey })"
    :ref="setElement"
    :disabled="disabled"
    :hidden="hidden"
    style="display: block; height: 30px"
  >
    {{ text ?? itemKey }}
  </button>
  <a
    v-else-if="link"
    v-bind="mergeProps(listItemAttributes(list, item), { 'data-key': itemKey })"
    :ref="setElement"
    href="#list"
    style="display: block; height: 30px"
  >
    {{ text ?? itemKey }}
  </a>
  <div
    v-else
    v-bind="mergeProps(listItemAttributes(list, item), { 'data-key': itemKey })"
    :ref="setElement"
    :hidden="hidden"
    :aria-disabled="disabled ? 'true' : undefined"
    :style="{ height: '30px', visibility: invisible ? 'hidden' : undefined }"
  >
    {{ text ?? itemKey }}
  </div>
</template>
