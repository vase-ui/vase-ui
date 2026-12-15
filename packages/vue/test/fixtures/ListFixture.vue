<script setup lang="ts">
import { provide, shallowRef, type PropType } from 'vue';
import { useList, type HighlightReason } from '../../src/list/list';
import { useTypeahead } from '../../src/list/typeahead';
import ListFixtureItem from './ListFixtureItem.vue';

type Item = {
  key: string;
  text?: string;
  disabled?: boolean;
  native?: boolean;
  hidden?: boolean;
  invisible?: boolean;
  link?: boolean;
  absent?: boolean;
};

// A list of items in a box that scrolls, with an input that owns the focus in virtual mode.
const props = defineProps({
  items: { type: Array as PropType<Item[]>, required: true },
  orientation: { type: String as PropType<'vertical' | 'horizontal'>, default: 'vertical' },
  loop: { type: Boolean, default: true },
  virtual: Boolean,
  canLeave: Boolean,
  dir: String,
  /** Items in a box before the container. */
  before: { type: Array as PropType<Item[]>, default: () => [] },
  /** Runs each time the highlight state of an item gets a notice of a change. */
  onHighlightNotice: Function as PropType<() => void>,
});
const emit = defineEmits<{ highlight: [entry: string] }>();
const container = shallowRef<HTMLElement | null>(null);
const outerBox = shallowRef<HTMLElement | null>(null);
// The container is the box around the items of `before` and the box of `items`.
const outer = shallowRef(false);
const input = shallowRef<HTMLElement | null>(null);
const list = useList({
  orientation: () => props.orientation,
  loop: () => props.loop,
  container: () => (outer.value ? outerBox.value : container.value),
  owner: () => (props.virtual ? input.value : null),
  canLeave: () => props.canLeave,
  onHighlight: (item, reason: HighlightReason) =>
    emit('highlight', `${item?.element.dataset.key ?? 'none'} ${reason}`),
});
const typeahead = useTypeahead(list);
provide('list', list);
provide('highlightNotice', props.onHighlightNotice);
defineExpose({ list, outer });

function onKeydown(event: KeyboardEvent) {
  if (!typeahead.onKeydown(event)) list.onKeydown(event);
}
</script>

<template>
  <input
    v-if="virtual"
    :ref="(el) => (input = el as HTMLElement)"
    aria-label="Owner"
    @keydown="onKeydown"
  />
  <div :ref="(el) => (outerBox = el as HTMLElement)">
    <div>
      <ListFixtureItem v-for="item in before" :key="item.key" :item-key="item.key" />
    </div>
    <div
      :ref="(el) => (container = el as HTMLElement)"
      data-testid="container"
      tabindex="-1"
      :dir="dir"
      style="height: 90px; width: 200px; overflow: auto"
      @keydown="onKeydown"
    >
      <ListFixtureItem
        v-for="item in items"
        :key="item.key"
        :item-key="item.key"
        :text="item.text"
        :disabled="item.disabled"
        :native="item.native"
        :hidden="item.hidden"
        :invisible="item.invisible"
        :link="item.link"
        :absent="item.absent"
      />
    </div>
  </div>
</template>
