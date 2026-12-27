<script setup lang="ts">
import type { PropType } from 'vue';
import { Accordion } from '../../src/accordion';
import { Calendar } from '../../src/calendar';
import { Combobox } from '../../src/combobox';
import { DateField } from '../../src/date-field';
import { Dialog } from '../../src/dialog';
import { Drawer } from '../../src/drawer';
import { Fieldset } from '../../src/fieldset';
import { Menu } from '../../src/menu';
import { Meter } from '../../src/meter';
import { NavigationMenu } from '../../src/navigation-menu';
import { Popover } from '../../src/popover';
import { Progress } from '../../src/progress';
import { Select } from '../../src/select';
import { Tabs } from '../../src/tabs';
import { TimeClock } from '../../src/time-clock';
import { TimePicker } from '../../src/time-picker';
import { Toast } from '../../src/toast';

// Each part that names or describes itself, in the smallest tree that gives it both. The part `part` has
// the attributes `given` and `data-named`.
const props = defineProps({
  part: { type: String, required: true },
  given: { type: Object as PropType<Record<string, unknown>>, required: true },
});
const of = (part: string) => (part === props.part ? { ...props.given, 'data-named': '' } : {});
const isIn = (family: string) => props.part.startsWith(`${family}.`);
const calendarView = () =>
  props.part.startsWith('Calendar.Year') && props.part !== 'Calendar.YearSelect'
    ? 'year'
    : /^Calendar\.Month(Grid|Cell)$/.test(props.part)
      ? 'month'
      : 'day';
const toast = { id: 'a' };
</script>

<template>
  <Accordion.Root v-if="isIn('Accordion')" :default-value="['a']">
    <Accordion.Item value="a">
      <Accordion.Header><Accordion.Trigger>Trigger</Accordion.Trigger></Accordion.Header>
      <Accordion.Panel v-bind="of('Accordion.Panel')">Content</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
  <Calendar.Root
    v-else-if="isIn('Calendar')"
    locale="en-US"
    :default-view="calendarView()"
    v-bind="of('Calendar.Root')"
  >
    <Calendar.PreviousButton v-bind="of('Calendar.PreviousButton')" />
    <Calendar.NextButton v-bind="of('Calendar.NextButton')" />
    <Calendar.MonthSelect v-bind="of('Calendar.MonthSelect')" />
    <Calendar.YearSelect v-bind="of('Calendar.YearSelect')" />
    <Calendar.MonthGrid v-bind="of('Calendar.MonthGrid')">
      <template #row="{ months }">
        <Calendar.MonthGridRow>
          <Calendar.MonthCell :month="months[0]!" v-bind="of('Calendar.MonthCell')" />
        </Calendar.MonthGridRow>
      </template>
    </Calendar.MonthGrid>
    <Calendar.YearGrid v-bind="of('Calendar.YearGrid')" />
    <Calendar.Months>
      <template #month="{ month }">
        <Calendar.Month :month="month">
          <Calendar.Caption />
          <Calendar.Grid v-bind="of('Calendar.Grid')">
            <Calendar.GridHeader>
              <Calendar.GridHeaderRow>
                <Calendar.WeekNumberHeader v-bind="of('Calendar.WeekNumberHeader')" />
              </Calendar.GridHeaderRow>
            </Calendar.GridHeader>
            <Calendar.GridBody>
              <template #week="{ week }">
                <Calendar.Week :week="week">
                  <template #day="{ day }">
                    <Calendar.Day :day="day">
                      <Calendar.DayButton v-bind="of('Calendar.DayButton')" />
                    </Calendar.Day>
                  </template>
                </Calendar.Week>
              </template>
            </Calendar.GridBody>
          </Calendar.Grid>
        </Calendar.Month>
      </template>
    </Calendar.Months>
  </Calendar.Root>
  <Combobox.Root v-else-if="isIn('Combobox')" default-open>
    <Combobox.Input aria-label="Items" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Group v-bind="of('Combobox.Group')">
              <Combobox.GroupLabel>Label</Combobox.GroupLabel>
              <Combobox.Item value="a">A</Combobox.Item>
            </Combobox.Group>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <DateField.Root v-else-if="isIn('DateField')" locale="en-US">
    <DateField.Input>
      <template #segment="{ segment }">
        <DateField.Segment
          v-if="segment.editable"
          :segment="segment"
          v-bind="of('DateField.Segment')"
        />
      </template>
    </DateField.Input>
  </DateField.Root>
  <Dialog.Root v-else-if="isIn('Dialog')" default-open :modal="false">
    <Dialog.Portal>
      <Dialog.Popup v-bind="of('Dialog.Popup')"
        ><Dialog.Title>Title</Dialog.Title
        ><Dialog.Description>Text</Dialog.Description></Dialog.Popup
      >
    </Dialog.Portal>
  </Dialog.Root>
  <Drawer.Root v-else-if="isIn('Drawer')" default-open :modal="false">
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup v-bind="of('Drawer.Popup')"
          ><Drawer.Title>Title</Drawer.Title
          ><Drawer.Description>Text</Drawer.Description></Drawer.Popup
        >
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
  <Fieldset.Root v-else-if="isIn('Fieldset')" v-bind="of('Fieldset.Root')">
    <Fieldset.Legend>Legend</Fieldset.Legend>
  </Fieldset.Root>
  <Menu.Root v-else-if="isIn('Menu')" default-open :modal="false">
    <Menu.Trigger>Trigger</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup v-bind="of('Menu.Popup')">
          <Menu.List v-if="part === 'Menu.List'" v-bind="of('Menu.List')">
            <Menu.Item>Item</Menu.Item>
          </Menu.List>
          <template v-else>
            <Menu.Group v-bind="of('Menu.Group')">
              <Menu.GroupLabel>Label</Menu.GroupLabel>
              <Menu.Item>Item</Menu.Item>
            </Menu.Group>
            <Menu.RadioGroup v-bind="of('Menu.RadioGroup')">
              <Menu.GroupLabel>Label</Menu.GroupLabel>
              <Menu.RadioItem value="a">A</Menu.RadioItem>
            </Menu.RadioGroup>
          </template>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <Meter.Root v-else-if="isIn('Meter')" :value="30" v-bind="of('Meter.Root')">
    <Meter.Label>Label</Meter.Label>
  </Meter.Root>
  <NavigationMenu.Root v-else-if="isIn('NavigationMenu')" default-value="a">
    <NavigationMenu.List>
      <NavigationMenu.Item value="a">
        <NavigationMenu.Trigger>Trigger</NavigationMenu.Trigger>
        <NavigationMenu.Content>Content</NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup v-bind="of('NavigationMenu.Popup')">
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
  <Popover.Root v-else-if="isIn('Popover')" default-open>
    <Popover.Trigger>Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup v-bind="of('Popover.Popup')">
          <Popover.Title>Title</Popover.Title><Popover.Description>Text</Popover.Description>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
  <Progress.Root v-else-if="isIn('Progress')" :value="30" v-bind="of('Progress.Root')">
    <Progress.Label>Label</Progress.Label>
  </Progress.Root>
  <Select.Root v-else-if="isIn('Select')" default-open :modal="false">
    <Select.Trigger aria-label="Items"><Select.Value /></Select.Trigger>
    <Select.Portal>
      <Select.Positioner :align-item-with-trigger="false">
        <Select.Popup>
          <Select.Group v-bind="of('Select.Group')">
            <Select.GroupLabel>Label</Select.GroupLabel>
            <Select.Item value="a">A</Select.Item>
          </Select.Group>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <Tabs.Root v-else-if="isIn('Tabs')" default-value="a">
    <Tabs.List><Tabs.Tab value="a">Tab</Tabs.Tab></Tabs.List>
    <Tabs.Panel value="a" v-bind="of('Tabs.Panel')">Content</Tabs.Panel>
  </Tabs.Root>
  <TimeClock.Root v-else-if="isIn('TimeClock')" locale="en-US">
    <TimeClock.ViewTrigger view="hour" v-bind="of('TimeClock.ViewTrigger')" />
    <TimeClock.Face v-bind="of('TimeClock.Face')" />
  </TimeClock.Root>
  <Toast.Provider v-else-if="isIn('Toast')">
    <Toast.Viewport aria-label="Notifications">
      <Toast.Root :toast="toast" v-bind="of(part)">
        <Toast.Title v-if="part === 'Toast.Root'">Title</Toast.Title>
        <Toast.Description>Text</Toast.Description>
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
  <TimePicker.Root v-else default-open locale="en-US">
    <TimePicker.Trigger>Trigger</TimePicker.Trigger>
    <Popover.Portal>
      <TimePicker.Positioner>
        <TimePicker.Popup aria-label="Time">
          <TimePicker.Column unit="hour" v-bind="of('TimePicker.Column')" />
        </TimePicker.Popup>
      </TimePicker.Positioner>
    </Popover.Portal>
  </TimePicker.Root>
</template>
