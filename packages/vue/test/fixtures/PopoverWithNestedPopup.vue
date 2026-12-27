<script setup lang="ts">
import type { PropType } from 'vue';
import { Combobox } from '../../src/combobox';
import { Menu } from '../../src/menu';
import { Popover } from '../../src/popover';
import { PreviewCard } from '../../src/preview-card';
import { Select } from '../../src/select';
import { Tooltip } from '../../src/tooltip';

// A popover, open with no `hover`, whose popup holds a menu between two buttons, or one other part.
// An input follows the trigger of the popover. `to` is the container of each portal.
defineProps({
  nested: {
    type: String as PropType<'menu' | 'combobox' | 'select' | 'preview-card' | 'tooltip'>,
    required: true,
  },
  hover: Boolean,
  to: Object as PropType<HTMLElement>,
});
</script>

<template>
  <Popover.Root :default-open="!hover">
    <Popover.Trigger
      data-testid="popover-trigger"
      :open-on-hover="hover"
      :delay="0"
      :close-delay="0"
    >
      Popover
    </Popover.Trigger>
    <input data-testid="after-trigger" aria-label="After the trigger" />
    <Popover.Portal :to>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover-popup">
          <button v-if="nested === 'menu'" data-testid="before">Before</button>
          <Menu.Root v-if="nested === 'menu'">
            <Menu.Trigger data-testid="menu-trigger">Menu</Menu.Trigger>
            <Menu.Portal :to>
              <Menu.Positioner>
                <Menu.Popup data-testid="menu-popup">
                  <Menu.Item data-testid="item" :close-on-click="false">Item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <Select.Root v-else-if="nested === 'select'">
            <Select.Trigger data-testid="select-trigger">Select</Select.Trigger>
            <Select.Portal :to>
              <Select.Positioner>
                <Select.Popup data-testid="select-popup">
                  <Select.Item value="apple">Apple</Select.Item>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
          <PreviewCard.Root v-else-if="nested === 'preview-card'">
            <button data-testid="before">Before</button>
            <PreviewCard.Trigger data-testid="preview-card-trigger" href="#card" :delay="0">
              Card
            </PreviewCard.Trigger>
            <PreviewCard.Portal :to>
              <PreviewCard.Positioner>
                <PreviewCard.Popup data-testid="preview-card-popup">Card</PreviewCard.Popup>
              </PreviewCard.Positioner>
            </PreviewCard.Portal>
          </PreviewCard.Root>
          <Tooltip.Root v-else-if="nested === 'tooltip'">
            <Tooltip.Trigger data-testid="tooltip-trigger" :delay="0">Tooltip</Tooltip.Trigger>
            <Tooltip.Portal :to>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="tooltip-popup">Tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
          <Combobox.Root v-else :items="['Apple', 'Banana', 'Cherry']">
            <Combobox.Input data-testid="combobox-input" aria-label="Fruit" />
            <Combobox.Portal :to>
              <Combobox.Positioner>
                <Combobox.Popup data-testid="combobox-popup">
                  <Combobox.List>
                    <template #item="{ item }">
                      <Combobox.Item :value="item">{{ item }}</Combobox.Item>
                    </template>
                  </Combobox.List>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
          <button v-if="nested === 'menu'" data-testid="after">After</button>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>
