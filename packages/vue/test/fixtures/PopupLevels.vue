<script setup lang="ts">
import { computed, type PropType } from 'vue';
import { AlertDialog } from '../../src/alert-dialog';
import { Combobox } from '../../src/combobox';
import { ContextMenu } from '../../src/context-menu';
import { Dialog } from '../../src/dialog';
import { Drawer } from '../../src/drawer';
import { Menu } from '../../src/menu';
import { Menubar } from '../../src/menubar';
import { Popover } from '../../src/popover';
import { Select } from '../../src/select';
import { Tooltip } from '../../src/tooltip';

type Props = Record<string, unknown>;
type Family =
  | 'drawer'
  | 'dialog'
  | 'alert-dialog'
  | 'popover'
  | 'tooltip'
  | 'menu'
  | 'context-menu'
  | 'menubar'
  | 'select'
  | 'combobox';

// Each level is a popup in the popup of the level before it. Level `n` has the trigger `trigger-n`
// and the popup `popup-n`. A `menubar` is a menu in a menubar. A `menu` in a menu is a submenu. The
// trigger of a combobox is its input, and its popup has no `Empty`. The popup of a tooltip, a select
// and a combobox holds no other level.
const props = defineProps({
  levels: {
    type: Array as PropType<{ family: Family; root: Props; portal?: Props }[]>,
    required: true,
  },
  index: { type: Number, default: 0 },
  /** The menubar of the level is around it. */
  bar: Boolean,
});
const level = computed(() => props.levels[props.index]!);
const inMenu = computed(() => /menu/.test(props.levels[props.index - 1]?.family ?? ''));
const menu = computed(() => {
  if (inMenu.value) return { ...Menu, Root: Menu.SubmenuRoot, Trigger: Menu.SubmenuTrigger };
  return level.value.family === 'context-menu' ? ContextMenu : Menu;
});
const dialogs = { drawer: Drawer, dialog: Dialog, 'alert-dialog': AlertDialog };
const dialog = computed(() => dialogs[level.value.family as keyof typeof dialogs]);
const placed = { popover: Popover, tooltip: Tooltip };
const beside = computed(() => placed[level.value.family as keyof typeof placed]);
const POPUP_STYLE = 'position: fixed; left: 100px; top: 100px; width: 300px; height: 300px';
</script>

<template>
  <component :is="dialog.Root" v-if="dialog" v-bind="level.root">
    <component :is="dialog.Trigger" :data-testid="`trigger-${index}`">Open {{ index }}</component>
    <component :is="dialog.Portal" v-bind="level.portal">
      <component :is="dialog.Viewport">
        <component :is="dialog.Popup" :data-testid="`popup-${index}`" :style="POPUP_STYLE">
          <button>Button {{ index }}</button>
          <PopupLevels v-if="levels[index + 1]" :levels="levels" :index="index + 1" />
        </component>
      </component>
    </component>
  </component>
  <component :is="beside.Root" v-else-if="beside" v-bind="level.root">
    <component :is="beside.Trigger" :data-testid="`trigger-${index}`">Open {{ index }}</component>
    <component :is="beside.Portal" v-bind="level.portal">
      <component :is="beside.Positioner">
        <component :is="beside.Popup" :data-testid="`popup-${index}`">
          <button v-if="level.family === 'popover'">Button {{ index }}</button>
          <PopupLevels v-if="levels[index + 1]" :levels="levels" :index="index + 1" />
        </component>
      </component>
    </component>
  </component>
  <Menubar v-else-if="level.family === 'menubar' && !bar">
    <PopupLevels :levels="levels" :index="index" bar />
  </Menubar>
  <component :is="menu.Root" v-else-if="/menu/.test(level.family)" v-bind="level.root">
    <component :is="menu.Trigger" :data-testid="`trigger-${index}`">Open {{ index }}</component>
    <Menu.Portal v-bind="level.portal">
      <component :is="menu.Positioner">
        <Menu.Popup :data-testid="`popup-${index}`">
          <Menu.Item>Item {{ index }}</Menu.Item>
          <PopupLevels v-if="levels[index + 1]" :levels="levels" :index="index + 1" />
        </Menu.Popup>
      </component>
    </Menu.Portal>
  </component>
  <Select.Root v-else-if="level.family === 'select'" v-bind="level.root">
    <Select.Trigger :data-testid="`trigger-${index}`" aria-label="Letter"
      ><Select.Value
    /></Select.Trigger>
    <Select.Portal v-bind="level.portal">
      <Select.Positioner :align-item-with-trigger="false">
        <Select.Popup :data-testid="`popup-${index}`">
          <Select.Item value="a">A</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <Combobox.Root v-else :items="['Apple', 'Banana']" v-bind="level.root">
    <Combobox.Input :data-testid="`trigger-${index}`" aria-label="Fruit" />
    <Combobox.Portal v-bind="level.portal">
      <Combobox.Positioner>
        <Combobox.Popup :data-testid="`popup-${index}`">
          <Combobox.List>
            <template #item="{ item }">
              <Combobox.Item :value="item">{{ item }}</Combobox.Item>
            </template>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>
