<script setup lang="ts">
import { Autocomplete } from '@vase-ui/vue/autocomplete';
import { Combobox } from '@vase-ui/vue/combobox';
import { ContextMenu } from '@vase-ui/vue/context-menu';
import { Menu } from '@vase-ui/vue/menu';
import { Menubar } from '@vase-ui/vue/menubar';
import { NavigationMenu } from '@vase-ui/vue/navigation-menu';
import { PreviewCard } from '@vase-ui/vue/preview-card';
import { Select } from '@vase-ui/vue/select';
import { Toast, type ToastManager } from '@vase-ui/vue/toast';
import { Tooltip } from '@vase-ui/vue/tooltip';
import MarginToast from './MarginToast.vue';

const props = defineProps<{ family: string; anchor: HTMLElement; toastManager?: ToastManager }>();
const popup = { 'data-testid': 'popup', style: 'width: 120px; margin: 16px' };
const placement = {
  'data-testid': 'positioner',
  anchor: props.anchor,
  side: 'bottom' as const,
  align: 'center' as const,
  sideOffset: 8,
};
</script>

<template>
  <Tooltip.Root v-if="family === 'Tooltip'" default-open>
    <Tooltip.Portal>
      <Tooltip.Positioner v-bind="placement">
        <Tooltip.Popup v-bind="popup">Tip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
  <PreviewCard.Root v-else-if="family === 'Preview Card'" default-open>
    <PreviewCard.Portal>
      <PreviewCard.Positioner v-bind="placement">
        <PreviewCard.Popup v-bind="popup">Card</PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
  <Menu.Root v-else-if="family === 'Menu'" default-open>
    <Menu.Portal>
      <Menu.Positioner v-bind="placement">
        <Menu.Popup v-bind="popup">
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <ContextMenu.Root v-else-if="family === 'Context Menu'" default-open>
    <ContextMenu.Portal>
      <ContextMenu.Positioner v-bind="placement">
        <ContextMenu.Popup v-bind="popup">
          <ContextMenu.Item>Item</ContextMenu.Item>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
  <Menubar v-else-if="family === 'a submenu of a Menubar'">
    <Menu.Root default-open>
      <Menu.Trigger>File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.SubmenuRoot default-open>
              <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner v-bind="placement">
                  <Menu.Popup v-bind="popup">
                    <Menu.Item>Item</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
  <NavigationMenu.Root v-else-if="family === 'Navigation Menu'" default-value="one">
    <NavigationMenu.List>
      <NavigationMenu.Item value="one">
        <NavigationMenu.Trigger>One</NavigationMenu.Trigger>
        <NavigationMenu.Content>Content</NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner v-bind="placement">
        <NavigationMenu.Popup v-bind="popup">
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
  <Select.Root v-else-if="family === 'Select'" default-open default-value="a">
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner v-bind="placement" :align-item-with-trigger="false">
        <Select.Popup v-bind="popup">
          <Select.List>
            <Select.Item value="a">
              <Select.ItemText>A</Select.ItemText>
            </Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <Combobox.Root v-else-if="family === 'Combobox'" default-open :items="['a']">
    <Combobox.Input aria-label="Fruit" />
    <Combobox.Portal>
      <Combobox.Positioner v-bind="placement">
        <Combobox.Popup v-bind="popup">
          <Combobox.List>
            <template #item="{ item }"
              ><Combobox.Item :value="item">{{ item }}</Combobox.Item></template
            >
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <Autocomplete.Root v-else-if="family === 'Autocomplete'" default-open :items="['a']">
    <Autocomplete.Input aria-label="Fruit" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner v-bind="placement">
        <Autocomplete.Popup v-bind="popup">
          <Autocomplete.List>
            <template #item="{ item }"
              ><Autocomplete.Item :value="item">{{ item }}</Autocomplete.Item></template
            >
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
  <Toast.Provider v-else :toast-manager="toastManager">
    <MarginToast :popup="popup" />
  </Toast.Provider>
</template>
