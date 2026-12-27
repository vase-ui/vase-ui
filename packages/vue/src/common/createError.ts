/**
 * The text of each error of the package, by its code. `{0}`, `{1}` and so on take the values of
 * the error, in order. A production build has no texts: https://vase-ui.com/errors shows them.
 */
export const errorMessages = {
  1: '<Accordion.Item> must be inside <Accordion.Root>. Without a root the item has no value to read. Put the item inside <Accordion.Root>.',
  2: 'A part of Accordion must be inside <Accordion.Item>. Without an item the part has no open state to read. Put the part inside <Accordion.Item>.',
  3: '<Avatar.{0}> must be inside <Avatar.Root>. Without a root the part has no image status to read. Put the part inside <Avatar.Root>.',
  4: 'A month cell or a year cell of Calendar must be inside <Calendar.MonthGrid> or <Calendar.YearGrid>. Without the grid the cell has no row, so the keys cannot move the focus by a row. Put the cell inside its grid.',
  5: 'The `modifiers` prop of <{0}> has the key `{1}`. A day uses the attribute `data-{2}` for a meaning of its own, so the attribute would have two meanings. Rename the modifier.',
  6: 'A part of a month of Calendar must be inside <Calendar.Month>. Without a month the part has no weeks to show. Put the part inside <Calendar.Month>.',
  7: '<Calendar.DayButton> must be inside <Calendar.Day>. Without a day the button has no date to select. Put the button inside <Calendar.Day>.',
  8: 'A part of Calendar must be inside <Calendar.Root> or <RangeCalendar.Root>. Without a root the part has no days and no selection to show. Put the part inside a root.',
  9: '<{0}> has `broadcastCalendar` and shows the calendar `{1}`. The broadcast calendar is made of Gregorian months, so no other calendar can show it. Remove `broadcastCalendar`, or set `calendar="gregory"`.',
  10: 'A part of Collapsible must be inside <Collapsible.Root>. Without a root the part has no open state to read. Put the part inside <Collapsible.Root>.',
  11: '<Combobox.ChipRemove> must be inside <Combobox.Chip>. Without a chip the button has no value to remove. Put the button inside <Combobox.Chip>.',
  12: '<Autocomplete.{0}> must be inside <Autocomplete.Root>. Without a root the part has no combobox. Put the part inside its root.',
  13: '<Combobox.{0}> or <Autocomplete.{0}> must be inside <Combobox.Root> or <Autocomplete.Root>. Without a root the part has no combobox. Put the part inside its root.',
  14: '<{0}.{1}> must be inside <{0}.Portal>. Put the part inside <{0}.Portal>.',
  15: '<{0}.{1}> must be inside <{0}.Positioner>. Put the part inside <{0}.Positioner>.',
  16: '<Combobox.{0}> must be inside <Combobox.Chips>. Without the chips the part has no value. Put the part inside <Combobox.Chips>.',
  17: 'useFilteredItems() must be called in a component inside a root of Combobox or Autocomplete. Without a root there are no items. Call it in a component inside the root.',
  18: 'A part of a date or time field must be inside its root. Without a root the part has no value to show. Put the part inside <DateField.Root> or <TimeField.Root>.',
  19: '<{0}> needs the global `Temporal`, and this JavaScript engine does not have it. The part cannot make or compare a date without it. Load a Temporal polyfill, such as `temporal-polyfill/global`, before the app mounts.',
  20: '<ContextMenu.Trigger> must be inside <ContextMenu.Root>. Without a root the trigger has no menu to open. Put the trigger inside <ContextMenu.Root>.',
  21: '<DatePicker.TimeField> needs a picker whose value has a time. Without a time the field has no segments to show. Set `granularity` to `hour`, `minute` or `second`, or give the picker a `Temporal.PlainDateTime` or a `Temporal.ZonedDateTime`.',
  22: '<DatePicker.{0}> must be inside <DatePicker.Root>. Without a root the part has no value and no popup. Put the part inside <DatePicker.Root>.',
  23: '<DateRangePicker.{0}> must be inside <DateRangePicker.Root>. Without a root the part has no range and no popup. Put the part inside <DateRangePicker.Root>.',
  24: '<Dialog.{0}> must be inside <Dialog.Root>, <AlertDialog.Root> or <Drawer.Root>. Without a root the part has no dialog. Put the part inside one of these roots.',
  25: '<{0}.Trigger> must be inside <{0}.Root>, or it must have a `handle`. Without a root the trigger has no dialog to open. Put the trigger inside <{0}.Root>, or pass a `handle`.',
  26: '<{0}.{1}> must be inside <{0}.Portal>. Without the portal the part is not above the page. Put the part inside <{0}.Portal>.',
  27: '<Drawer.Popup> must be inside <Drawer.Viewport>. The viewport holds the swipe of the drawer. Put the popup inside <Drawer.Viewport>.',
  28: '<Drawer.{0}> must be inside <Drawer.Root>. Without a root the part has no drawer. Put the part inside <Drawer.Root>.',
  29: '<Field.{0}> must be inside <Field.Root>. Without a root the part has no control to label, describe or validate. Put the part inside <Field.Root>.',
  30: '<Menu.SubmenuTrigger> must be inside <Menu.SubmenuRoot>. Without a submenu root the trigger has no submenu to open. Put the trigger inside <Menu.SubmenuRoot>.',
  31: '<Menu.{0}> must be in a menu inside <Menu.FilterProvider>. Without a provider the menu has no query. Put the root of the menu inside <Menu.FilterProvider>.',
  32: '<Menu.GroupLabel> must be inside <Menu.Group> or <Menu.RadioGroup>. Without a group the label names nothing. Put the label inside a group.',
  33: '<Menu.RadioItem> must be inside <Menu.RadioGroup>. Without a group the item has no value to check. Put the item inside <Menu.RadioGroup>.',
  34: '<Menu.{0}> must be inside <Menu.Root>, <Menu.SubmenuRoot> or <ContextMenu.Root>. Without a root the part has no menu. Put the part inside a root of a menu.',
  35: '<Menu.Trigger> must be inside <Menu.Root>, or it must have a `handle`. Without a root the trigger has no menu to open. Put the trigger inside <Menu.Root>, or pass a `handle`.',
  36: '<Menu.{0}> must be inside <Menu.Portal>. Put the part inside <Menu.Portal>.',
  37: '<Menu.{0}> must be inside <Menu.Positioner>. Put the part inside <Menu.Positioner>.',
  38: '<Meter.{0}> must be inside <Meter.Root>. Without a root the part has no value to show. Put the part inside <Meter.Root>.',
  39: '<NavigationMenu.{0}> must be inside <NavigationMenu.{1}>. Put the part inside <NavigationMenu.{1}>.',
  40: '<NumberField.{0}> must be inside <NumberField.Root>. Without a root the part has no value to show or to change. Put the part inside <NumberField.Root>.',
  41: 'A part of OTP Field must be inside <OTPField.Root>. Without a root the part has no value to show. Put the part inside <OTPField.Root>.',
  42: '<Popover.{0}> must be inside <Popover.Root>. Without a root the part has no popover. Put the part inside <Popover.Root>.',
  43: '<Popover.Trigger> must be inside <Popover.Root>, or it must have a `handle`. Without a root the trigger has no popover to open. Put the trigger inside <Popover.Root>, or pass a `handle`.',
  44: '<Popover.{0}> must be inside <Popover.Positioner>. Put the part inside <Popover.Positioner>.',
  45: '<Popover.{0}> must be inside <Popover.Portal>. Put the part inside <Popover.Portal>.',
  46: 'The handle has no trigger with the id "{0}". Give this id to a trigger of the root, or open the popup with the id of one of its triggers.',
  47: '<PreviewCard.{0}> must be inside <PreviewCard.Root>. Without a root the part has no preview card. Put the part inside <PreviewCard.Root>.',
  48: '<PreviewCard.Trigger> must be inside <PreviewCard.Root>, or it must have a `handle`. Without a root the trigger has no preview card to open. Put the trigger inside <PreviewCard.Root>, or pass a `handle`.',
  49: '<PreviewCard.{0}> must be inside <PreviewCard.Positioner>. Put the part inside <PreviewCard.Positioner>.',
  50: '<PreviewCard.{0}> must be inside <PreviewCard.Portal>. Put the part inside <PreviewCard.Portal>.',
  51: '<Progress.{0}> must be inside <Progress.Root>. Without a root the part has no value to show. Put the part inside <Progress.Root>.',
  52: '<Radio> must be inside <RadioGroup>. A radio with no group cannot hold a choice. Put <Radio> inside <RadioGroup>.',
  53: '<Resizable.{0}> must be inside <Resizable.Root>. Without a root the part has no size to read or to change. Put the part inside <Resizable.Root>.',
  54: '<ScrollArea.{0}> must be inside <ScrollArea.Root>. Without a root the part has no scroll position to read. Put the part inside <ScrollArea.Root>.',
  55: '<ScrollArea.Thumb> must be inside <ScrollArea.Scrollbar>. Without a scrollbar the thumb has no axis to move on. Put the thumb inside <ScrollArea.Scrollbar>.',
  56: '<ScrollArea.Content> must be inside <ScrollArea.Viewport>. Without a viewport the content has no area to scroll in. Put the content inside <ScrollArea.Viewport>.',
  57: '<Select.GroupLabel> must be inside <Select.Group>. Without a group the label names nothing. Put the label inside <Select.Group>.',
  58: '<Select.ItemText> must be inside <Select.Item>. Without an item the text belongs to no option. Put the text inside <Select.Item>.',
  59: '<Select.{0}> must be inside <Select.Root>. Without a root the part has no value and no popup. Put the part inside <Select.Root>.',
  60: '<Select.{0}> must be inside <Select.Positioner>. Put the part inside <Select.Positioner>.',
  61: '<Select.{0}> must be inside <Select.Portal>. Put the part inside <Select.Portal>.',
  62: '<Slider.{0}> must be inside <Slider.Root>. Without a root the part has no value to show or to change. Put the part inside <Slider.Root>.',
  63: 'A tab or an indicator of Tabs must be inside <Tabs.List>. Without a list the part has no list element to read and no keyboard navigation. Put the part inside <Tabs.List>.',
  64: 'A part of Tabs must be inside <Tabs.Root>. Without a root the part has no value and no orientation. Put the part inside <Tabs.Root>.',
  65: 'A part of TimeClock must be inside <TimeClock.Root>. Without a root the part has no time to show or to change. Put the part inside <TimeClock.Root>.',
  66: '<TimePicker.{0}> must be inside <TimePicker.{1}>. Without it the item has no time to give. Put the item inside <TimePicker.{1}>.',
  67: '<TimePicker.{0}> must be inside <TimePicker.Root>. Without a root the part has no value and no popup. Put the part inside <TimePicker.Root>.',
  68: '{0} must be inside <Toast.Provider>. Without a provider the part has no toasts. Put the part inside <Toast.Provider>.',
  69: '<Toast.{0}> must be inside <Toast.Root>. Without a root the part has no toast. Put the part inside <Toast.Root>.',
  70: '<Toast.{0}> must be inside <Toast.Positioner>. Put the part inside <Toast.Positioner>.',
  71: 'A part of Toolbar must be inside <Toolbar.Root>. Without a root the part has no orientation and no disabled state. Put the part inside <Toolbar.Root>.',
  72: '<Tooltip.{0}> must be inside <Tooltip.Root>. Without a root the part has no tooltip. Put the part inside <Tooltip.Root>.',
  73: '<Tooltip.Trigger> must be inside <Tooltip.Root>, or it must have a `handle`. Without a root the trigger has no tooltip to open. Put the trigger inside <Tooltip.Root>, or pass a `handle`.',
  74: '<Tooltip.{0}> must be inside <Tooltip.Positioner>. Put the part inside <Tooltip.Positioner>.',
  75: '<Tooltip.{0}> must be inside <Tooltip.Portal>. Put the part inside <Tooltip.Portal>.',
  76: '<DatePicker.{0}>, <DateRangePicker.{0}> or <TimePicker.{0}> must be inside <DatePicker.Root>, <DateRangePicker.Root> or <TimePicker.Root>. Without a root the part has no value and no popup. Put the part inside its root.',
} as const;

type Code = keyof typeof errorMessages;

/** One value for each placeholder `{0}`, `{1}` and so on of the text. */
type Values<
  Text extends string,
  Found extends string[] = [],
> = Text extends `${string}{${Found['length']}}${string}`
  ? Values<Text, [...Found, string]>
  : Found;

/** The message of a development build before the values take their places, for the errors page. */
export function developmentText(code: Code | `${Code}`): string {
  return `Vase UI error #${code}: ${errorMessages[code]}`;
}

/**
 * The error of a code. A development build gives the code and the text with the values. A
 * production build gives the code, the values and the address of the text.
 */
export function createError<C extends Code>(
  code: C,
  ...values: Values<(typeof errorMessages)[C]>
): Error {
  // eslint-disable-next-line no-restricted-syntax -- Each error of the package comes from here.
  return new Error(
    process.env.NODE_ENV !== 'production'
      ? values.reduce<string>(
          // A replacement string reads `$&` and `$'` as patterns, so a function gives the value.
          (text, value, index) => text.replaceAll(`{${index}}`, () => value),
          developmentText(code),
        )
      : `Vase UI error #${code} ${JSON.stringify(values)}: https://vase-ui.com/errors#${code}`,
  );
}
