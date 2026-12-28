<script setup lang="ts">
import type { Component, PropType } from 'vue';
import { Menu } from '../../src/menu';
import PartInShape from './PartInShape.vue';
import type { PartShape } from './partShape';

// An open Menu with one item, for `testGivenAttributes`.
defineProps({
  part: { type: String, required: true },
  shape: { type: String as PropType<PartShape>, required: true },
  tag: { type: String, required: true },
  attributes: { type: Object as PropType<Record<string, unknown>>, required: true },
  onAct: { type: Function as PropType<() => void>, default: () => {} },
});
</script>

<template>
  <Menu.Root default-open @open-change="onAct">
    <Menu.Trigger>Menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot v-if="part === 'Menu.SubmenuTrigger'" @open-change="onAct">
            <PartInShape
              :is="Menu.SubmenuTrigger"
              :shape="shape"
              :tag="tag"
              :attributes="attributes"
            />
          </Menu.SubmenuRoot>
          <Menu.RadioGroup v-else-if="part === 'Menu.RadioItem'" @value-change="onAct">
            <PartInShape
              :is="Menu.RadioItem as Component"
              :shape="shape"
              :tag="tag"
              :attributes="{ value: 'a', ...attributes }"
            />
          </Menu.RadioGroup>
          <PartInShape
            v-else-if="part === 'Menu.CheckboxItem'"
            :is="Menu.CheckboxItem"
            :shape="shape"
            :tag="tag"
            :attributes="{ onCheckedChange: onAct, ...attributes }"
          />
          <PartInShape
            v-else
            :is="part === 'Menu.LinkItem' ? Menu.LinkItem : Menu.Item"
            :shape="shape"
            :tag="tag"
            :attributes="{ closeOnClick: true, ...attributes }"
          />
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>
