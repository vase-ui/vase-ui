# Changelog

## 2027.1.0

Matches Base UI 1.10.0 (commit `37df60d9`), as 2026.12.13 does.

### Changed

Each one can need a change in your CSS.

- **List that enters from `@starting-style { max-height: 0 }`**: a list inside the popup, with `max-height: var(--available-height)` and a transition, now runs this transition at an open. The popup can then open on a side that has too little room, as in 2026.12.12, because the list has no height when the side is chosen. Write the `max-height`, the transition and the `@starting-style` on the popup, not on the list. ([#1083](https://github.com/vase-ui/vase-ui/pull/1083))
- **Content with a style for the side of the popup**: with a style such as `[data-side=top]` and a transition, the content now moves to this style when an open puts the popup on its other side. In 2026.12.13, it had this style at once. To have no movement, remove the transition from the content. ([#1083](https://github.com/vase-ui/vase-ui/pull/1083))

### Fixed

An open keeps the transitions that the content of a popup starts for its own reasons. In 2026.12.13, it ended some of them. ([#1083](https://github.com/vase-ui/vase-ui/pull/1083))

- `Combobox` and `Autocomplete`: a text of the highlighted item can move to an end that follows the width of the popup, such as with `100cqi`. It now moves there when a key opens the popup. In 2026.12.13, it stood at its end at once.
- The other popups, such as `Popover`: a transition that the content starts in the same update as the place of the popup now runs.

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build. One bundler built both columns.

| Measure                  | 2026.12.13 (B) | 2027.1.0 (B) |
| ------------------------ | -------------: | -----------: |
| Packed                   |      1,054,954 |    1,055,906 |
| Unpacked                 |      4,982,469 |    4,985,610 |
| Vapor sources (unpacked) |      2,436,350 |    2,438,184 |
| Raw                      |      2,587,543 |    2,595,828 |
| gzip                     |        848,123 |      851,049 |
| Brotli                   |        736,800 |      739,584 |

## 2026.12.13

Matches Base UI 1.10.0 (commit `37df60d9`), as 2026.12.12 does.

### Changed

Read these first. Each one can need a change in your app or in its tests.

- **New reason `'close-watcher'`**: on Android, the back gesture now closes a popup above an open drawer, and the change has this `reason`. It is new for `openChange` of `AlertDialog`, `Autocomplete`, `Combobox`, `ContextMenu`, `DatePicker`, `DateRangePicker`, `Dialog`, `Menu`, `Popover`, `PreviewCard`, `Select`, `TimePicker` and `Tooltip`, and for `valueChange` of `NavigationMenu`. `Drawer` already had it. Add it to a type that lists all reasons and to a `switch` over them. A browser does not let a page stop each back gesture. When `event.cancelable` of the details is `false`, `cancel()` does not keep the popup open. ([#1080](https://github.com/vase-ui/vase-ui/pull/1080))
- **`cancel()` in a submenu with `closeParentOnEsc`**: at Escape, the submenu now stays open with its parent menus. In 2026.12.12, the parent menu closed, and the submenu closed with it. ([#1081](https://github.com/vase-ui/vase-ui/pull/1081))
- **`allowPropagation()` in more than one popup**: one Escape now goes on to each next popup below, until a popup does not allow the propagation. In 2026.12.12, it most often stopped at the second popup, and at the first one when the focus was outside the popups. To keep a popup open, do not call `allowPropagation()` in the popup above it. ([#1081](https://github.com/vase-ui/vase-ui/pull/1081))
- **`max-height` of `Select.Popup`**: with no `Select.List`, the popup had an inline `max-height: 100%`. It has none now, so a `max-height` in a class of the popup has an effect. Remove one that you do not want. ([#1078](https://github.com/vase-ui/vase-ui/pull/1078))

### Fixed

**Select**

- A popup that covers its trigger stays inside its `max-height` when the user scrolls the list. In 2026.12.12, it could grow past `max-height: var(--available-height)`. This occurred with a transition of all properties, and at an open after the trigger moved. ([#1078](https://github.com/vase-ui/vase-ui/pull/1078))
- Near the upper or the lower edge of the window, the popup has no room to cover its trigger. It now opens beside the trigger and inside the window, also at the first open and with a transition. It then follows the trigger, unless you set `disableAnchorTracking`. In 2026.12.12, the first open could put a long list above the window, and the popup did not follow the trigger. ([#1079](https://github.com/vase-ui/vase-ui/pull/1079))

**Each popup with a positioner**

- A popup with `max-height: var(--available-height)` and a transition of all properties opens at its final height. In 2026.12.12, this transition ran at the open. ([#1078](https://github.com/vase-ui/vase-ui/pull/1078))
- A change of `disableAnchorTracking` has an effect while the popup is open. With `false`, the popup goes to its anchor and follows it. With `true`, it stays at its place. ([#1079](https://github.com/vase-ui/vase-ui/pull/1079))

**Drawer on Android**

No test of these repairs ran on an Android device. The tests use a mock of `CloseWatcher` and the `CloseWatcher` of a desktop browser.

- The back gesture closes the popup that Escape closes first, one at a time, and then the drawer. In 2026.12.12, the gesture left the page when a dialog was above the drawer. With another popup above, such as a select or a menu, it closed the drawer. ([#1080](https://github.com/vase-ui/vase-ui/pull/1080))
- A drawer that stays open after a back gesture, because your app holds `open`, also gets the next gesture. In 2026.12.12, that gesture left the page. ([#1080](https://github.com/vase-ui/vase-ui/pull/1080))

**Menu, ContextMenu and Menubar**

- With `closeParentOnEsc` on each submenu, one Escape closes all the menus. In 2026.12.12, it most often closed two levels, and one level when the focus was outside the popups. ([#1081](https://github.com/vase-ui/vase-ui/pull/1081))
- When your app holds `open` of a submenu with `closeParentOnEsc`, one Escape gives one `openChange`. In 2026.12.12, it gave more than one. ([#1081](https://github.com/vase-ui/vase-ui/pull/1081))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build. One bundler built both columns.

| Measure                  | 2026.12.12 (B) | 2026.12.13 (B) |
| ------------------------ | -------------: | -------------: |
| Packed                   |      1,052,190 |      1,054,964 |
| Unpacked                 |      4,972,037 |      4,982,469 |
| Vapor sources (unpacked) |      2,430,348 |      2,436,350 |
| Raw                      |      2,580,586 |      2,587,543 |
| gzip                     |        845,425 |        848,123 |
| Brotli                   |        734,444 |        736,800 |

## 2026.12.12

Matches Base UI 1.10.0 (commit `37df60d9`), as 2026.12.11 does.

### Changed

Read these first. Each one can need a change in your app or in its tests.

- **Default slot that comes or goes**: `Calendar.DayButton`, `Calendar.MonthCell`, `Calendar.YearCell`, `Calendar.WeekNumber`, `Meter.Value`, `Progress.Value` and `Slider.Value` render a new element when you add or remove their default slot at run time. This applies with no `as` and no `element` slot. In 2026.12.11, the element stayed. To keep the element, always give the slot, and change its content. ([#1071](https://github.com/vase-ui/vase-ui/pull/1071))
- **Vapor mode in Chromium**: a part that has the focus can lose it when your app takes a `tabindex` out of the `v-bind` object of the part. Examples are the items of `Select`, `Combobox` and `Menu`, `Combobox.Chip`, and a `Button`, `Tabs.Tab` or `Collapsible.Trigger` on a tag of `as` that is no native button. The part gets its own `tabindex` back, but not the focus. In 2026.12.11, it kept the focus. To keep it, change the value and do not remove the attribute. A pull request for Vue corrects this ([vuejs/core#16900](https://github.com/vuejs/core/pull/16900)). ([#1060](https://github.com/vase-ui/vase-ui/pull/1060), [#1066](https://github.com/vase-ui/vase-ui/pull/1066), [#1067](https://github.com/vase-ui/vase-ui/pull/1067))
- **New attribute in the HTML**: `Calendar.MonthSelect`, `Calendar.YearSelect` and the seven parts of the first entry have `data-allow-mismatch="text"`. `NumberField.Input` has `data-allow-mismatch="attribute"`. This breaks only a test that compares all the HTML or all the attributes of a part. ([#1070](https://github.com/vase-ui/vase-ui/pull/1070), [#1071](https://github.com/vase-ui/vase-ui/pull/1071))
- **Order of the attributes**: some parts write the same attributes in another order, in the server HTML and in the browser. Examples are the triggers of the popups, `Combobox.Input`, the items of a list, the buttons of `Calendar`, `DateField.Input`, `Resizable.Panel` and `Resizable.Handle`. This breaks only a test that compares the HTML as text. ([#1060](https://github.com/vase-ui/vase-ui/pull/1060), [#1062](https://github.com/vase-ui/vase-ui/pull/1062), [#1063](https://github.com/vase-ui/vase-ui/pull/1063), [#1066](https://github.com/vase-ui/vase-ui/pull/1066), [#1068](https://github.com/vase-ui/vase-ui/pull/1068))
- **`Progress.Value` in Vapor mode**: with no value, the element holds an empty text node. This breaks only a test that counts the child nodes, such as `toBeEmptyDOMElement`. Compare `textContent` with an empty string. ([#1071](https://github.com/vase-ui/vase-ui/pull/1071))

### Fixed

**Object values in a `ref`**

`ref()` and `reactive()` wrap an object in a proxy. A part now matches an object with its proxy. In 2026.12.11, it did not, so such a value needed a `shallowRef()`, `markRaw()` or, in `Select` and `Combobox`, `isItemEqualToValue`. ([#1075](https://github.com/vase-ui/vase-ui/pull/1075))

- `Select`, `Combobox` and `Menu.RadioItem`: the item of the value shows as selected. With `multiple`, a second press on an item removes it. In 2026.12.11, it added the item again.
- `RadioGroup`, `Tabs`, `Accordion` and `NavigationMenu`: the item of the value shows as checked, active or open.

**Focus ring**

In older versions of WebKit, a key that moves the focus after a mouse press now shows the ring in more places. In 2026.12.11, no ring showed there. ([#1056](https://github.com/vase-ui/vase-ui/pull/1056))

- `Calendar` and `RangeCalendar`: Enter or Space on a day outside the month, on a month or on a year.
- `Toast`: a key that presses `Toast.Close`, and F6, Escape, Tab and Shift+Tab. A toast also gets the ring when its control with the ring leaves.
- `RadioGroup`: Ctrl, Alt or Meta with an arrow key, after which the focus goes back to its radio.

**Accordion and Collapsible**

- A panel keeps its size variables, such as `--accordion-panel-height`, when your app removes the last `style` that it gave. In 2026.12.11, the variables went with that style. ([#1067](https://github.com/vase-ui/vase-ui/pull/1067))

**Toast**

- In a virtual DOM app with the Vapor parts, a `Toast.Root` with its title and description in the `element` slot does not render in a loop. In 2026.12.11, it rendered again and again, until Vue stopped it with "Maximum recursive updates exceeded". ([#1065](https://github.com/vase-ui/vase-ui/pull/1065))

**Server render and hydration**

The `Intl` data of a server and a browser can differ, and then they write a date or a number in other ways.

- `Calendar.MonthSelect` and `Calendar.YearSelect` hydrate with no warning. In 2026.12.11, Vue reported each option that differed in development. ([#1070](https://github.com/vase-ui/vase-ui/pull/1070))
- `Calendar.DayButton`, `Calendar.MonthCell`, `Calendar.YearCell`, `Calendar.WeekNumber`, `Meter.Value`, `Progress.Value`, `Slider.Value` and `NumberField.Input` hydrate with no warning when they write their own text. In 2026.12.11, Vue reported each difference in development. For each of them but `NumberField.Input`, it also wrote an error to the console in production. ([#1071](https://github.com/vase-ui/vase-ui/pull/1071))
- The names in the `aria-label` of the calendar parts have the words of the browser after the hydration. In 2026.12.11, they kept the words of the server. They still do so with `as` and with the `element` slot, until the name changes. ([#1062](https://github.com/vase-ui/vase-ui/pull/1062), [#1071](https://github.com/vase-ui/vase-ui/pull/1071))

### Performance

The template of most parts now binds each attribute by its name. Before, each part gave Vue one object, and Vue compared each key of it at every update. Many parts now mount or update faster. The package is larger, and some parts use more memory or mount more slowly.

The numbers are from Chromium. Each one compares a change with the code before that change.

- **Buttons**: each button part keeps fewer computed values. With Vue 3.5, 100 `Tabs` use 0.40 MB less memory, which is 1.3 kB for each tab. In the benchmarks, they use 7.86 MB after this change and 7.96 MB after the changes below. ([#1057](https://github.com/vase-ui/vase-ui/pull/1057), [#1074](https://github.com/vase-ui/vase-ui/pull/1074))
- **Items of `Combobox`, `Select` and `Menu`**: a mount of 200 items takes about 10% less CPU time in Vapor mode and 12% less with the virtual DOM. With `as`, the time is the same. With the `element` slot, a mount is 11% to 20% slower, which is 2 to 6 µs for each item, and an item uses 0.7 to 2 kB more memory. ([#1060](https://github.com/vase-ui/vase-ui/pull/1060))
- **Form controls**: a mount of 200 `Button` or `Toggle` takes 11% to 25% less CPU time. A mount of 100 `Slider` or `OTPField` takes 11% to 19% less. `Progress`, `Meter`, `Toolbar`, `Slider`, `Form` and `OTPField` use up to 1.1 kB more memory each. A part with the `element` slot mounts some µs more slowly. The times of the other families are equal or lower, within the noise. ([#1064](https://github.com/vase-ui/vase-ui/pull/1064))
- **Calendars**: a mount takes 7% to 12% less CPU time, a change of the month 5% to 6% less, and a move of the selection 9% to 17% less. With a default slot, the day, month and year cells use 5% more memory in Vapor mode, and `Calendar.MonthCell` mounts 3% to 4% more slowly there. ([#1062](https://github.com/vase-ui/vase-ui/pull/1062), [#1071](https://github.com/vase-ui/vase-ui/pull/1071))
- **Popups**: an update of 200 triggers of `Popover`, `PreviewCard`, `Tooltip`, `Dialog`, `AlertDialog` and `Drawer` takes 6% to 25% less CPU time, and a mount takes no more. In Vapor mode, an unmount takes up to 7% more. ([#1063](https://github.com/vase-ui/vase-ui/pull/1063))
- **Menus and toasts**: an update of 200 triggers takes 9% to 30% less CPU time, and a mount 1% to 31% less. A mount of 200 toasts takes 4% to 16% less. An open menu or a toast uses up to 2.1 kB more memory. ([#1065](https://github.com/vase-ui/vase-ui/pull/1065))
- **`Select` and `Combobox`**: a mount of 200 `Combobox.Chip` takes 12% less CPU time in Vapor mode and 9% less with the virtual DOM. In Vapor mode, an update takes 14% less for `Combobox.Input` and `Select.Trigger`, and 18% less for `Combobox.Trigger`. On a page with no other part, a virtual DOM mount of `Combobox.Trigger` takes up to 4% more. ([#1068](https://github.com/vase-ui/vase-ui/pull/1068))
- **`Avatar` and `Tabs`**: a mount of 200 `Avatar` takes about 21% less CPU time in Vapor mode and 10% less with the virtual DOM. `Tabs` gain in two steps. The first one takes 4% off a virtual DOM mount and 11% off an update. The second one takes 6% off a mount of 200 tabs in Vapor mode and 9% off with the virtual DOM, and 11% and 13% off an update. ([#1066](https://github.com/vase-ui/vase-ui/pull/1066), [#1067](https://github.com/vase-ui/vase-ui/pull/1067))
- **Labels**: in Vapor mode, a label that gets attributes from your app uses about 0.3 kB more memory. ([#1067](https://github.com/vase-ui/vase-ui/pull/1067), [#1069](https://github.com/vase-ui/vase-ui/pull/1069))

The benchmarks compare the code with all these changes but [#1070](https://github.com/vase-ui/vase-ui/pull/1070), [#1071](https://github.com/vase-ui/vase-ui/pull/1071) and [#1075](https://github.com/vase-ui/vase-ui/pull/1075) with the code before [#1060](https://github.com/vase-ui/vase-ui/pull/1060). Against the other Vue libraries of the same run, a mount takes 4% less time in Vapor mode and the same time with Vue 3.5. Two runs of almost the same code differ by 2% to 3%, so this gain is small. The memory in Chromium is 1% higher. With Vue 3.5, an app with Vue and all ten components of the benchmark is 115.4 kB with gzip, not 106.7 kB. In Vapor mode, it is 116.2 kB, not 108.9 kB. ([#1074](https://github.com/vase-ui/vase-ui/pull/1074))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build. One bundler built both columns. The sums grow because most parts now have each attribute in their template.

| Measure                  | 2026.12.11 (B) | 2026.12.12 (B) |
| ------------------------ | -------------: | -------------: |
| Packed                   |      1,003,893 |      1,052,180 |
| Unpacked                 |      4,712,296 |      4,972,037 |
| Vapor sources (unpacked) |      2,315,347 |      2,430,348 |
| Raw                      |      2,386,428 |      2,580,586 |
| gzip                     |        795,700 |        845,425 |
| Brotli                   |        694,482 |        734,444 |

## 2026.12.11

Matches Base UI 1.10.0 (commit `37df60d9`), as 2026.12.10 does.

### Changed

Read these first. Each one can need a change in your app or in its tests.

- **Names that you give**: an `aria-label` replaces the name that a part has from its title, label or trigger. In 2026.12.10, that name won. This applies to `Dialog.Popup`, `Drawer.Popup`, `Popover.Popup`, `Accordion.Panel`, `Tabs.Panel` and the groups of `Menu`, `Select` and `Combobox`. It also applies to `Input`, `NumberField.Input`, `Combobox.Input`, `Combobox.Trigger` and `Select.Trigger` with a label that is not a native `<label>`. The list of `Select`, `Combobox` and `Autocomplete` takes the same name as its control. `Toast.Root` differs: its title still wins. ([#1045](https://github.com/vase-ui/vase-ui/pull/1045), [#1050](https://github.com/vase-ui/vase-ui/pull/1050))
- **Blank and `undefined` names**: a blank or `undefined` `aria-label` or `aria-labelledby` keeps the name of the part. The same is true for `aria-describedby` on `Dialog.Popup`, `Drawer.Popup`, `Popover.Popup` and `Toast.Root`. In 2026.12.10, such a value could remove the name or the description. To remove one, give `null` to that attribute. ([#1045](https://github.com/vase-ui/vase-ui/pull/1045), [#1049](https://github.com/vase-ui/vase-ui/pull/1049), [#1050](https://github.com/vase-ui/vase-ui/pull/1050), [#1051](https://github.com/vase-ui/vase-ui/pull/1051))
- **Date Picker, Date Range Picker and Time Picker in a `Field`**: the field becomes touched, and `validationMode="blur"` validates it, when the focus leaves the fields, the trigger and the popup. This comes after `valueCommitted`. In 2026.12.10, an open from the field already validated it, before the user picked a date. A leave of the trigger or a press outside the popup did not. ([#1026](https://github.com/vase-ui/vase-ui/pull/1026))
- **Toast**: each toast, `Toast.Action` and `Toast.Close` has its own tab stop, also with high priority and in a collapsed stack. `Toast.Viewport` has none. Shift+Tab from after the viewport goes to the last control of the last toast. In 2026.12.10, it went to the toast itself. Tab still goes to the first toast. This breaks only a test that follows or counts the tab stops. ([#1033](https://github.com/vase-ui/vase-ui/pull/1033))
- **Tabs**: on a tab that is not a `<button>`, Space selects the tab when the user releases the key, as on a `<button>`. In 2026.12.10, the press of the key selected it. This breaks only a test that sends `keydown` alone. ([#1032](https://github.com/vase-ui/vase-ui/pull/1032))
- **Date Picker and Date Range Picker**: the text of the `Trigger` has the locale of the root. A `LocaleProvider` between the root and the trigger no longer changes it. Put the provider around the root, or set `locale` on the root. ([#1015](https://github.com/vase-ui/vase-ui/pull/1015))
- **Filterable Menu**: the text of `Menu.Empty` comes one task after its live region, so that a screen reader can announce it. In 2026.12.10, both came at the same time. This breaks only a test that reads the text at once. ([#1037](https://github.com/vase-ui/vase-ui/pull/1037))

### Added

- The type `Anchor` comes from the entries `popover`, `preview-card` and `tooltip`, and `FocusTarget` from `alert-dialog`, `dialog`, `drawer`, `popover` and `select`. Use them for a wrapper that has the prop `anchor`, `initialFocus` or `finalFocus`. ([#1042](https://github.com/vase-ui/vase-ui/pull/1042))

### Fixed

**Focus ring**

- After a mouse press, a key that moves the focus shows the ring on the element that it reaches, also in older versions of WebKit, such as WebKitGTK 2.52. In 2026.12.10, no ring showed in those versions. This applies to `Tabs`, `RadioGroup`, `Toolbar`, `ToggleGroup`, `NavigationMenu`, the lists of `TimePicker`, the calendars and the chips of `Combobox`. It also applies to F6 in `Resizable` and `Toast`, and to a key that closes a toast. ([#1055](https://github.com/vase-ui/vase-ui/pull/1055))

**Popups**

- With `keepMounted`, a popup with an animation that cannot end by itself hides at its close. Examples are an endless, a paused and a scroll-driven animation. In 2026.12.10, a navigation menu with one did not hide, and a filterable menu kept its query. ([#1031](https://github.com/vase-ui/vase-ui/pull/1031))
- A `Popover` with an endless animation loses its fixed size after it moves to another trigger. ([#1031](https://github.com/vase-ui/vase-ui/pull/1031))
- A trigger with a `handle` that hydrates after its open root shows the open state. In 2026.12.10, the trigger of a `Menu`, `Tooltip` or `PreviewCard` stayed closed in the DOM, with no `data-popup-open`. ([#1017](https://github.com/vase-ui/vase-ui/pull/1017))
- A trigger that gets another `handle` during a hover does not stop the hover of the other triggers. ([#1031](https://github.com/vase-ui/vase-ui/pull/1031))
- `Tooltip`: with `keepMounted`, a tooltip that leaves gets `data-instant="delay"` when another tooltip of its group opens. ([#1031](https://github.com/vase-ui/vase-ui/pull/1031))

**Select, Combobox and Autocomplete**

- `Combobox`: ArrowDown and ArrowUp on a closed combobox highlight an item also when the parent holds `open`. In 2026.12.10, no item had the highlight. ([#1038](https://github.com/vase-ui/vase-ui/pull/1038))
- `Select`: after an ArrowUp whose open the app refuses, the next open with Enter highlights the first item. In 2026.12.10, it highlighted the last item. ([#1038](https://github.com/vase-ui/vase-ui/pull/1038))
- `Select` and `Combobox`: `data-dirty` goes when the user picks an object that `isItemEqualToValue` finds equal to the first value. In 2026.12.10, this worked only with `multiple`. ([#1030](https://github.com/vase-ui/vase-ui/pull/1030))
- `Combobox`: an `anchor` that gives no element leaves the popup at the input group, as with no `anchor`. In 2026.12.10, the popup went to the input. ([#1039](https://github.com/vase-ui/vase-ui/pull/1039))
- `Combobox.Trigger`: a character that the user types on a closed trigger does not start the search of the browser. A letter of a composition picks no item. ([#1038](https://github.com/vase-ui/vase-ui/pull/1038))

**Menu and Context Menu**

- `Menu.Input` keeps the text of a composition when the menu renders. On Android, it filters at each input, not only at the end of a word. A composition gives one `valueChange` for its last text, not two. ([#1037](https://github.com/vase-ui/vase-ui/pull/1037))
- In a filterable menu, the arrow key toward the start closes a submenu that the pointer opened, when the caret is at the start. ([#1038](https://github.com/vase-ui/vase-ui/pull/1038))
- With `highlightItemOnHover` set to `false`, a submenu that the pointer entered stays open when the pointer then rests on another submenu trigger. ([#1031](https://github.com/vase-ui/vase-ui/pull/1031))
- ArrowDown and ArrowUp on the trigger highlight an item also when the parent sets `open` a tick later. ([#1038](https://github.com/vase-ui/vase-ui/pull/1038))
- `ContextMenu`: with an `anchor` that gives no element, the menu opens at the pointer. In 2026.12.10, it was invisible. ([#1043](https://github.com/vase-ui/vase-ui/pull/1043))

**Toast**

- A toast with `initialFocus` gives the focus back to the element outside the toasts that had it last. In 2026.12.10, the focus went to the element that had it before the toast, also when the user had moved to a field and typed there. ([#1048](https://github.com/vase-ui/vase-ui/pull/1048))
- A menu item that closes its own toast gives the focus back. It goes where the close of that toast sends it. A dialog that a toast opened does the same when the dialog closes. In 2026.12.10, no element had the focus. ([#1052](https://github.com/vase-ui/vase-ui/pull/1052))
- A toast with no `initialFocus` gives the focus back to the element that had it before, also after Escape closed a menu of the toast. In 2026.12.10, no element then had the focus. ([#1053](https://github.com/vase-ui/vase-ui/pull/1053))
- When the element from before the toasts cannot take the focus, for example because it left the DOM, the focus goes to the last element that had it while a toast was open. In 2026.12.10, no element had it. ([#1053](https://github.com/vase-ui/vase-ui/pull/1053))
- A swipe closes the toast unless the user moves 10 px or more back before the release. In 2026.12.10, a last move of 1 px back kept the toast. A second pointer no longer replaces the swipe. ([#1028](https://github.com/vase-ui/vase-ui/pull/1028))
- With `aria-labelledby` set to `null`, a toast with no title keeps its description. ([#1049](https://github.com/vase-ui/vase-ui/pull/1049))

**Drawer**

- With `keepMounted`, a nested drawer leaves `--drawer-height` on the drawer below until its leave ends. ([#1031](https://github.com/vase-ui/vase-ui/pull/1031))

**Fields**

- A `Field.Label` follows a new `id` of an `OTPField`, a `Select`, a `Combobox`, or a date or time field. In 2026.12.10, the label then named no control. ([#1034](https://github.com/vase-ui/vase-ui/pull/1034))
- A field in a disabled `CheckboxGroup` has no validity, as in a disabled `RadioGroup`. In 2026.12.10, it stayed invalid. ([#1020](https://github.com/vase-ui/vase-ui/pull/1020))
- `OTPField.Input` keeps the text of a composition when it renders. After a new character or a lock ends the composition, the slot takes the next text. ([#1044](https://github.com/vase-ui/vase-ui/pull/1044))
- Date and time pickers: with Tab out of the popup, `valueCommitted` comes in the focus event, not from a timer. ([#1035](https://github.com/vase-ui/vase-ui/pull/1035))

**Tabs, toolbars and groups**

- The arrow keys of `RadioGroup` and `ToggleGroup` skip an `inert` item. In 2026.12.10, an `inert` toggle stopped the keys, and an `inert` radio became checked. ([#1032](https://github.com/vase-ui/vase-ui/pull/1032))
- `Tabs`: a text input or a button in a tab keeps its own keys. In 2026.12.10, an arrow key in the input moved the focus to another tab, and Enter on the button did not press it. ([#1032](https://github.com/vase-ui/vase-ui/pull/1032))

**Slider, Resizable, Range Calendar and Time Clock**

- `RangeCalendar`: a second finger does not change the drag of the first one. ([#1021](https://github.com/vase-ui/vase-ui/pull/1021))
- `RangeCalendar` and `Slider`: a drag ends when another element takes the pointer. In `RangeCalendar`, it then makes no range. ([#1021](https://github.com/vase-ui/vase-ui/pull/1021))
- `TimeClock`: a drag ends at the first move with no button down, as after a release outside the window. It commits the last value. ([#1021](https://github.com/vase-ui/vase-ui/pull/1021))
- `Slider` and `Resizable`: a `pointerdown` that a script sends gives no `NotFoundError`. ([#1021](https://github.com/vase-ui/vase-ui/pull/1021))
- `Resizable`: F6 passes over a `<details>` with no `<summary>`, which cannot take the focus. In 2026.12.10, F6 stopped there. ([#1016](https://github.com/vase-ui/vase-ui/pull/1016))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build. One bundler built both columns.

| Measure                  | 2026.12.10 (B) | 2026.12.11 (B) |
| ------------------------ | -------------: | -------------: |
| Packed                   |      1,025,151 |      1,003,896 |
| Unpacked                 |      4,879,570 |      4,712,296 |
| Vapor sources (unpacked) |      2,422,411 |      2,315,347 |
| Raw                      |      2,390,099 |      2,386,428 |
| gzip                     |        792,306 |        795,700 |
| Brotli                   |        689,259 |        694,482 |

## 2026.12.10

Matches Base UI 1.10.0 (commit `37df60d9`). 2026.12.9 matched Base UI 1.9.0, with later changes. Base UI 1.10.0 also has three previews: Listbox, Password Field and the filter of Select. Vase UI does not have them, because the API of a preview can change. ([#988](https://github.com/vase-ui/vase-ui/pull/988), [#1001](https://github.com/vase-ui/vase-ui/pull/1001), [#1003](https://github.com/vase-ui/vase-ui/pull/1003), [#1005](https://github.com/vase-ui/vase-ui/pull/1005))

### Changed

Read these first. Each one can need a change in your app or in its tests.

- **Vapor**: the Vapor parts need Vue 3.6.0-rc.21 or later. The default parts still need Vue 3.5.46 or later. ([#977](https://github.com/vase-ui/vase-ui/pull/977))
- **Scroll Area**: `ScrollArea.Content` sets the four `--scroll-area-overflow-*` variables to `initial`, so the elements in it do not inherit them. If an element in the content reads one, set that variable to `inherit` on `ScrollArea.Content`. An `inherit` on the element alone, as the page of 2026.12.9 showed, no longer has an effect. A style on the viewport or on a scrollbar needs no change. ([#997](https://github.com/vase-ui/vase-ui/pull/997))
- **CSP Provider**: with `disableStyleElements`, replace the rules of Scroll Area in your style sheet with the [new rules](https://vase-ui.com/utils/csp-provider), and put them at the start. Without them, the scrollbar stays hidden, but the scroll does not get faster. ([#997](https://github.com/vase-ui/vase-ui/pull/997))
- **Errors**: the text of a development error starts with `Vase UI error #N:`, where `N` is its code. In 2026.12.9, it started with `Vase UI:`. This breaks only a test that compares the text. Warnings keep `Vase UI:`. ([#986](https://github.com/vase-ui/vase-ui/pull/986))
- **Popups with a `Viewport` part**: they stand on whole device pixels, so their text is sharp. On the sides `top` and `left`, the `bottom` and `right` of the positioner are `calc(100% - Npx)`, not a number of pixels. This breaks only code that reads these inline styles. With `positionMethod: 'fixed'`, a pinch zoom no longer moves such a popup away from its anchor. A scroll does not move an open popup by one device pixel. ([#1000](https://github.com/vase-ui/vase-ui/pull/1000))
- **Labels**: a part gets its name from the `id` that the element of its label, title or description has. The same is true for a tab and its panel. With the `element` slot or `as`, that `id` can differ from the one that the part gives. In 2026.12.9, `aria-labelledby`, `aria-describedby` and `aria-controls` then named an `id` that no element had. An element with no `id` now has no reference. ([#992](https://github.com/vase-ui/vase-ui/pull/992))
- **Menu, Select and Combobox**: after a press on a trigger that then leaves the DOM, the close gives the focus to no element. An example is a menu item that deletes the row of its menu. In 2026.12.9, the focus went to the element that had it before the press. To choose the element, use `finalFocus`. If a `mousedown` listener on the trigger prevents the default, the focus still goes back to the element that kept it. ([#1003](https://github.com/vase-ui/vase-ui/pull/1003))
- **Filterable Menu**: `Menu.Input` has the name `search` and belongs to no form. The form around the menu does not get the query, and Enter does not submit it. ([#996](https://github.com/vase-ui/vase-ui/pull/996))

### Added

- `DateField`, `TimeField`, `DatePicker`, `DateRangePicker` and `TimePicker` send `valueCommitted` one time when the user ends an entry: the focus leaves the part, Enter, a pick in the popup, a press on `Clear` or a fill of the browser. Save the value there. `update:modelValue` comes at each digit that completes a date, so a typed 2027 also gives the years 2, 20 and 202. A partial entry commits nothing. ([#979](https://github.com/vase-ui/vase-ui/pull/979), [#1002](https://github.com/vase-ui/vase-ui/pull/1002))
- `Select.Root` sends `itemHighlighted`, with the types `Select.Root.HighlightEventReason` and `Select.Root.HighlightEventDetails`. ([#1005](https://github.com/vase-ui/vase-ui/pull/1005))
- `data-instant` tells a style to skip the animation of a popup. The popup and the positioner of `Select`, `Combobox` and `Autocomplete` have it, and their `state` has `instant`. The positioners of `Menu`, `ContextMenu`, `Popover`, `Tooltip` and `PreviewCard` have it too. `Menu` and `ContextMenu` now also give `click` for an arrow key that opens a menu and for a key on an item, and `dismiss` for an arrow key that closes a submenu. ([#989](https://github.com/vase-ui/vase-ui/pull/989), [#1003](https://github.com/vase-ui/vase-ui/pull/1003))
- The popup and the positioner of a submenu have `data-nested`. ([#996](https://github.com/vase-ui/vase-ui/pull/996))

### Fixed

**Popups**

- A popup with no `anchor` opens when its trigger leaves the DOM in the update of the open, as with `<Popover.Trigger v-if="!open">`. `Popover`, `Menu`, `Select` and `Combobox` open at the place of the trigger and take the focus. In 2026.12.9, the popup was invisible, and a modal one blocked the page. `Tooltip` and `PreviewCard` close. After a trigger left, a new `side`, `align` or `sideOffset` moves the popup from the place of the trigger, not from the corner of the page. ([#1010](https://github.com/vase-ui/vase-ui/pull/1010))
- A fast mouse press on macOS opens a popup in WebKit and Firefox as each other press does. In 2026.12.9, it could count as a press of a screen reader. A menu then opened with its first item highlighted, and a `Combobox.Trigger` beside the input opened nothing. ([#982](https://github.com/vase-ui/vase-ui/pull/982))
- A popup that covers the edge of its trigger stays open while the pointer crosses another trigger on its way to the popup. An example is a submenu with a negative `sideOffset`. In 2026.12.9, that other trigger opened its popup. ([#1008](https://github.com/vase-ui/vase-ui/pull/1008))
- A CSS `zoom` on `<html>` or `<body>` does not move a popup away from its anchor. This needs a browser with `Element.currentCSSZoom`. The package requires Floating UI 1.8.1. ([#980](https://github.com/vase-ui/vase-ui/pull/980))
- `initialFocus` and `finalFocus` take an element with no "Invalid prop" warning of Vue in development. ([#1007](https://github.com/vase-ui/vase-ui/pull/1007))
- After a close by the parent, a `finalFocus` function does not get the interaction type of an earlier close. A mouse or pen press that the browser cancels closes no popup. A modal popup reads `aria-live="OFF"` as `off`. ([#1003](https://github.com/vase-ui/vase-ui/pull/1003))
- `Popover`: when the focused element leaves the popup, the popup gets the focus. In 2026.12.9, no element had it. ([#1003](https://github.com/vase-ui/vase-ui/pull/1003))
- `Tooltip`: a new `timeout` of `Tooltip.Provider` also applies directly after a close. An open tooltip that moves to a trigger of another provider is in the group of that provider. ([#1003](https://github.com/vase-ui/vase-ui/pull/1003), [#991](https://github.com/vase-ui/vase-ui/pull/991))

**Select, Combobox and Autocomplete**

- `Select` keeps its value when a refetch gives its items new objects or new elements. In 2026.12.9, the value became `null`, or `[]` with `multiple`. For object values that you can fetch again, pass `isItemEqualToValue`. Without it, the value stays, but no item shows as selected, and with `multiple`, a press on the item adds it a second time. ([#987](https://github.com/vase-ui/vase-ui/pull/987), [#999](https://github.com/vase-ui/vase-ui/pull/999))
- `Select`: an item that comes to the value of an open list gets the highlight. ([#987](https://github.com/vase-ui/vase-ui/pull/987))
- `Combobox` and `Autocomplete`: with `autoHighlight`, the first of the new results has the highlight, until a key or the pointer highlights an item. In 2026.12.9, the highlight stayed on the old first match, so Enter took the wrong item. ([#998](https://github.com/vase-ui/vase-ui/pull/998))
- `Combobox` and `Autocomplete`: a highlight of the user stays on its item, or on an equal value, when the items change. ([#1005](https://github.com/vase-ui/vase-ui/pull/1005))
- `Combobox` and `Autocomplete`: a press on an icon in an `InputGroup` or `Chips` that has a tab stop gives the focus to the input. ([#998](https://github.com/vase-ui/vase-ui/pull/998))
- `itemHighlighted` of `Combobox`, `Autocomplete`, `Menu` and `ContextMenu` has the `FocusEvent` when an item takes the real focus. ([#998](https://github.com/vase-ui/vase-ui/pull/998))

**Menu and Menubar**

- With `keepMounted`, a filterable menu keeps its query and its items until the CSS transition or animation of its leave ends. In 2026.12.9, the query emptied at the close, so the items changed while the popup left. A menu that never opened, or whose close was cancelled, sends no `valueChange` with the reason `popup-close` at its unmount. ([#996](https://github.com/vase-ui/vase-ui/pull/996))
- After a pointer opens a filterable menu, `Menu.Input` keeps `data-highlighted` until a key or typed text highlights an item. A press beside the items keeps the focus in the input. In a horizontal list, Down opens a submenu from each place of the caret. ([#996](https://github.com/vase-ui/vase-ui/pull/996), [#1005](https://github.com/vase-ui/vase-ui/pull/1005))
- A menu that mounts open is the open menu of its menubar or its parent menu, so another menu closes it. A menu that unmounts while it is open leaves no open menu in its bar. ([#1003](https://github.com/vase-ui/vase-ui/pull/1003))
- A dialog with no portal in a submenu gets its own keys. In 2026.12.9, the menu took them. ([#991](https://github.com/vase-ui/vase-ui/pull/991))

**Toast**

- When the last toast closes, the focus goes back to the element that had it before. In 2026.12.9, it stayed on the empty viewport, unless F6 had moved it there. If that element cannot take the focus, no element has it, and the next Tab goes on from the place of the viewport. ([#981](https://github.com/vase-ui/vase-ui/pull/981))
- A press, a swipe or the timer that closes a toast gives the focus back to the element that had it, also while other toasts are open. A key that closes a toast moves the focus to the next toast. For a call of `close(id)`, the last input of the user decides. ([#1001](https://github.com/vase-ui/vase-ui/pull/1001), [#1006](https://github.com/vase-ui/vase-ui/pull/1006))
- Shift+Tab into the viewport goes on to the last toast, and Tab to the first one. This now includes a focus that comes from outside the page, from a frame or from a press on plain text. ([#985](https://github.com/vase-ui/vase-ui/pull/985))

**Number Field**

- The field reads the whole text of a number or refuses it. In 2026.12.9, a pasted `1 234,56` in `de-DE` gave 1, and so did `1,234` in `en-US` with `useGrouping: false`. They now give 1234.56 and 1234. `0.5` in `de-DE` gives 0.5, not 5. A space between groups of three digits is a group sign in each locale. Text that is not one number does not change the value. Examples are `12€50`, which a field with a EUR format read as 1250 in 2026.12.9, and `10 20` in `en-US`, which gave 10. A locale that groups with a space, such as `fr-FR`, still reads `10 20` as 1020. ([#993](https://github.com/vase-ui/vase-ui/pull/993))
- A step adds decimal numbers. With `min` 0, `step` 0.01 and `snapOnStep`, a step up from 16384 gives 16384.01. In 2026.12.9, it did nothing. A step also keeps small digits: 0.1000000000000001 and a step of 0.1 give 0.2000000000000001, not 0.2. ([#993](https://github.com/vase-ui/vase-ui/pull/993), [#1005](https://github.com/vase-ui/vase-ui/pull/1005))

**Drawer**

- A fast flick on `Drawer.SwipeArea` opens the drawer. A touch opens it after 6 px, so a tap opens nothing. A drag that goes more across the axis than along it opens nothing. ([#994](https://github.com/vase-ui/vase-ui/pull/994))
- A touch in a scroller that goes from right to left, in reverse or with a `zoom` moves the drawer only at the edge of the scroller. ([#994](https://github.com/vase-ui/vase-ui/pull/994))
- Of snap points that are at most 1 px apart, only the ones that a later point replaces go. So 102, 101 and 100 px give 102 and 100. In 2026.12.9, only 100 stayed. ([#994](https://github.com/vase-ui/vase-ui/pull/994))

**Groups, toolbars and checkboxes**

- `CheckboxGroup`: a press on the parent checkbox gives back the mixed value that the app set. In 2026.12.9, it gave back only the first value or a value that a press on a child made. The cycle also goes on when the app changes the value that a press asked for. ([#991](https://github.com/vase-ui/vase-ui/pull/991), [#1005](https://github.com/vase-ui/vase-ui/pull/1005))
- `RadioGroup` and `ToggleGroup`: the focused item keeps the tab stop, so Shift+Tab leaves the group, also when the app changes the value of the radio group. ([#1005](https://github.com/vase-ui/vase-ui/pull/1005))
- `RadioGroup`, `ToggleGroup`, `Toolbar` and `Menubar`: Tab reaches the group also when CSS hides its first item. The arrow keys of `RadioGroup` and `ToggleGroup` skip a hidden item. ([#1001](https://github.com/vase-ui/vase-ui/pull/1001))
- `Toolbar`: an item that takes the focus at its mount has the tab stop. ([#991](https://github.com/vase-ui/vase-ui/pull/991))
- `Checkbox` and `Switch`: an `aria-label` wins over a field label that is not a `<label>`. ([#991](https://github.com/vase-ui/vase-ui/pull/991))

**Calendar**

- A scoped style, `v-show` and `<Transition>` work on `Calendar.Caption`, `Calendar.Weekday` and `Calendar.ViewTrigger` in a production build. ([#978](https://github.com/vase-ui/vase-ui/pull/978))

**Tests of your app**

- The first example of each component mounts and takes input with no exception and no Vue warning in jsdom 31.3 and in happy-dom 21.0. In 2026.12.9, most popups, the tabs, the toasts, the scroll area and other parts gave an exception in jsdom. `Resizable` needs a real layout: its handle moves nothing in jsdom, and some layouts give a warning about a size of `NaN` in happy-dom. ([#1004](https://github.com/vase-ui/vase-ui/pull/1004))

### Performance

- `ScrollArea` with 5,000 elements in `ScrollArea.Content`: the time of one scroll fell from 6.03 to 0.07 ms in WebKit, from 1.34 to 0.02 ms in Chromium and from 1.40 to 0.05 ms in Firefox. A mount under `content-visibility: hidden` reads no size. ([#997](https://github.com/vase-ui/vase-ui/pull/997))
- `Select` with 300 items: an open renders at most two items, and a close renders none. In 2026.12.9, each one rendered all 300. ([#999](https://github.com/vase-ui/vase-ui/pull/999))
- `Menu` with 300 items: a close renders one item, not 300. ([#996](https://github.com/vase-ui/vase-ui/pull/996))
- The counts of `Select` and `Menu` do not apply to items in the `element` slot of the popup.

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build. One bundler built both columns, so the sums of 2026.12.9 differ from its own section.

| Measure                  | 2026.12.9 (B) | 2026.12.10 (B) |
| ------------------------ | ------------: | -------------: |
| Packed                   |     1,013,801 |      1,025,143 |
| Unpacked                 |     4,835,615 |      4,879,570 |
| Vapor sources (unpacked) |     2,379,753 |      2,422,411 |
| Raw                      |     2,367,057 |      2,390,099 |
| gzip                     |       780,724 |        792,306 |
| Brotli                   |       679,676 |        689,259 |

## 2026.12.9

Same Base UI release and commit as 2026.12.8.

### Fixed

- A date that the user types in a `DateField`, `DatePicker` or `DateRangePicker` does not become another date. In 2026.12.8, the month in the field limited the typed day, and the first digit of a year made a date that dropped the typed day. So 31 10 2026 typed over 2026-11-10 gave 0026-02-11, and 29 02 2024 gave 2024-02-28. Now a typed day takes 1 to 31, and the field keeps the typed numbers until the date is whole. The entry also ends when the focus leaves the field or Enter submits the form. Before the end, the field can show a day above the length of the month, such as 31 in November. Its value is then the last day of that month, and the field shows this value at the end. In February, the first digit 3 of a day waits for a second digit. The arrow keys stay in the length of the month. ([#975](https://github.com/vase-ui/vase-ui/pull/975))
- In `Resizable`, F6 in the last panel and Shift+F6 in the first panel go to the open toasts. In 2026.12.8, the focus went to the other end of the root, so F6 did not reach a toast. The same key in the toasts then moves the focus to the other end of the root, and the key in the other direction moves it back. With no toast, the focus goes to the other end as before. At the end of a root, a `keydown` listener of the page on the window now gets F6 before the focus moves. If the page prevents the event, or stops it before the window, the focus stays in the panel. ([#974](https://github.com/vase-ui/vase-ui/pull/974))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build.

| Measure                  | 2026.12.8 (B) | 2026.12.9 (B) |
| ------------------------ | ------------: | ------------: |
| Packed                   |     1,011,923 |     1,013,805 |
| Unpacked                 |     4,829,623 |     4,835,615 |
| Vapor sources (unpacked) |     2,376,513 |     2,379,753 |
| Raw                      |     2,384,571 |     2,388,365 |
| gzip                     |       788,016 |       789,333 |
| Brotli                   |       687,338 |       688,635 |

## 2026.12.8

Same Base UI release and commit as 2026.12.7.

### Fixed

- An open popup stays at its anchor, such as its trigger, when the layout around it moves. An example is a popup in a portal to a positioned element, when a sidebar or a banner appears beside that element. In 2026.12.7, the popup moved with its offset parent, such as that element, and stood away from its trigger. This applies to each popup with a `Positioner` part. After a move of the offset parent with no resize, the popup is at its anchor again one frame later. With `disableAnchorTracking`, the popup still moves with its offset parent. ([#968](https://github.com/vase-ui/vase-ui/pull/968))
- With `positionMethod: 'fixed'`, a popup with a `Viewport` part opens at its trigger on each side, also in an element that has a `transform`. The same is true for each `NavigationMenu`. In 2026.12.7, the place on the top and left sides counted from the window, not from the containing block of the popup. The popup then stood away from its trigger. ([#968](https://github.com/vase-ui/vase-ui/pull/968))
- A swipe of a `Drawer` does not render the content of `Drawer.Popup` and `Drawer.Indent` at each move. The two parts render at the start and at the end of the swipe, and when their state changes. In 2026.12.7, a long page or a drawer with many elements could drop frames. Each move writes `--drawer-swipe-movement-x`, `--drawer-swipe-movement-y` and `--drawer-swipe-progress` on the elements. So in the `element` slot, `props` holds the values of the last render. Read these variables in CSS. To set one of them yourself, use the `style` of the part, not of the element in this slot. ([#971](https://github.com/vase-ui/vase-ui/pull/971), [#973](https://github.com/vase-ui/vase-ui/pull/973))
- In `ScrollArea`, a scroll of the user renders a part only when the state of that part changes. This occurs at the start and at the end of the scroll, and when an edge starts or stops to have overflow. In 2026.12.7, each `scroll` event of the user rendered the parts and the content of their slots. An area with thousands of elements could then drop frames. ([#969](https://github.com/vase-ui/vase-ui/pull/969))
- In `ScrollArea`, `data-scrolling` stays for the whole scroll that a wheel, a key or a move of the pointer makes. This also applies when that event comes less than 100 ms after an earlier scroll. In 2026.12.7, `data-scrolling` could then end while the area still scrolled, such as in the smooth scroll after a key. ([#970](https://github.com/vase-ui/vase-ui/pull/970))
- In `Resizable`, F6 and Shift+F6 go to the page when no other panel can take the focus, so they reach a toast. Examples are a root with one panel, and a root whose other panels have a size of 0 or no control. In 2026.12.7, the focus went to the first control of the same panel. A nested root still loops through its panels when no outer root has another panel to go to. Shift+F6 in its first panel then goes to its last panel. ([#967](https://github.com/vase-ui/vase-ui/pull/967))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build.

| Measure                  | 2026.12.7 (B) | 2026.12.8 (B) |
| ------------------------ | ------------: | ------------: |
| Packed                   |     1,009,749 |     1,011,926 |
| Unpacked                 |     4,821,975 |     4,829,623 |
| Vapor sources (unpacked) |     2,371,620 |     2,376,513 |
| Raw                      |     2,379,709 |     2,384,571 |
| gzip                     |       785,968 |       788,016 |
| Brotli                   |       685,547 |       687,338 |

## 2026.12.7

Same Base UI release and commit as 2026.12.6.

### Fixed

- A popup that unmounts while it is open gives the focus back by the rules of a normal close, such as `finalFocus`. An example is a dialog with a `v-if`. In 2026.12.6, the focus went to `<body>`. The fix also applies when only the portal or the popup part unmounts. When nested popups unmount together, the focus goes to the target of the outermost popup, unless an inner popup has its own `finalFocus`. In a leave after its unmount, each popup is `inert`, as after a close. ([#961](https://github.com/vase-ui/vase-ui/pull/961))
- The focus goes to the correct element when code opens or closes a popup. When the `open` prop closes a menu, the focus in a submenu goes to the `finalFocus` of the menu. With no `finalFocus`, it goes where a normal close gives it. A popup that the user left with Tab gives the focus back when the prop opens and closes it again. A popover or a menu that a hover opened before takes the focus when the prop opens it. A `NavigationMenu` that a hover opened gives the focus in its content to the trigger when `modelValue` closes it. A popup can close with an open modal dialog in its content. It then gives the focus back when that dialog unmounts, also when the portals are `disabled`. In 2026.12.6, the focus did not move in these cases, or it went to `<body>`. ([#963](https://github.com/vase-ui/vase-ui/pull/963))
- A change by the `open` prop has no reason, and the popup does not keep the reason of the change before it. So the trigger of a `Popover`, a `Menu` or a picker has no `data-pressed` when the prop opens the popup after an earlier press. A `Tooltip` that Escape or a press on its trigger closed, and that the prop then opened and closed, opens again at Tab. ([#963](https://github.com/vase-ui/vase-ui/pull/963))
- In `Resizable`, a panel that mounts into a mounted `Resizable.Root` has its settled size in its first render. In 2026.12.6, this size was 0, so content that read the panel in `onMounted` got 0, and a transition of `flex-grow` could start from 0. When a `minSize` or a `maxSize` changes the layout, a panel before other panels can have another size in the `state` of its first render. It has its settled size before `onMounted` of its content. A panel that mounts collapsed gives no `collapsedChange`. The `update:modelValue` of a new panel comes before `onMounted` of its content. ([#962](https://github.com/vase-ui/vase-ui/pull/962))
- An open `Popover`, `DatePicker`, `DateRangePicker` or `TimePicker` does not go back to its `side` when its content gets smaller or after a scroll. The popup keeps its side while it fits there. So the input of a filter in a popover does not move to the other side of the trigger. With no room there, the popup goes to a side where it fits, and stays on it. A new `side`, `align`, `anchor` or `collisionAvoidance`, a move to another trigger and a new open choose the side again. ([#965](https://github.com/vase-ui/vase-ui/pull/965))
- In an open `Combobox`, `Autocomplete` or `Menu` with a filter, a new `side`, `align`, `anchor` or `collisionAvoidance` chooses the side again. In 2026.12.6, the popup kept its side, and a menu also kept its alignment. A popup that leaves stays on its side. Two changes of the popup size in one task cannot freeze the page. ([#965](https://github.com/vase-ui/vase-ui/pull/965))
- When code opens or closes a `Popover`, `Menu`, `Tooltip` or `PreviewCard`, the popup has no `data-instant`. This applies to the `open` prop, a handle and the `close()` of a template ref. In 2026.12.6, the popup could keep the value of the change before it, such as `dismiss` after Escape. A style that turns off the transition for `[data-instant]` then also skipped the transition of the change by code. After code opens a `Tooltip` or a `PreviewCard`, a press outside also closes it with no `data-instant`. A `Tooltip` still has the value `delay` when it opens while another tooltip of its group is open, or in the `timeout` after its close. ([#964](https://github.com/vase-ui/vase-ui/pull/964))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build.

| Measure                  | 2026.12.6 (B) | 2026.12.7 (B) |
| ------------------------ | ------------: | ------------: |
| Packed                   |     1,006,886 |     1,009,745 |
| Unpacked                 |     4,811,043 |     4,821,975 |
| Vapor sources (unpacked) |     2,364,318 |     2,371,620 |
| Raw                      |     2,367,921 |     2,379,709 |
| gzip                     |       781,023 |       785,968 |
| Brotli                   |       681,224 |       685,547 |

## 2026.12.6

Same Base UI release and commit as 2026.12.5.

### Fixed

- In `Combobox`, `Autocomplete`, `Select`, `Menu`, its submenus, `ContextMenu` and the menus of a `Menubar`, an item keeps its highlight when content moves under a pointer that rests. A status text above the items, a popup that grows or a scroll by the wheel can cause this. Enter then still picks the item. The next move of the pointer to a place that is no item removes a highlight of the pointer. A highlight of a key stays. ([#956](https://github.com/vase-ui/vase-ui/pull/956))
- In `DateField`, `TimeField` and the fields of `DatePicker`, `DateRangePicker` and `TimePicker`, Enter in a segment submits the form in Chromium too. The form needs a submit button, as for a native date input. With the `form` prop, Enter submits the form that the prop names, also when another form is around the field. ([#955](https://github.com/vase-ui/vase-ui/pull/955))
- While one of these fields is invalid, each segment has the `aria-describedby` of the group. This includes the ID of `Field.Error`, so a screen reader can read the error at each segment. While the field is not invalid, only the first segment has the IDs of the group. An `aria-describedby` of your own on a segment comes before these IDs. ([#955](https://github.com/vase-ui/vase-ui/pull/955))
- In `OTPField`, each `OTPField.Input` of an invalid field has the `aria-describedby` of the group in the same way. While the field is not invalid, only the first input has the IDs of the group. ([#957](https://github.com/vase-ui/vase-ui/pull/957))
- In a form with no submit button, an input of the type `date`, `month`, `week`, `time` or `datetime-local` does not block the submit at Enter in `OTPField` and `NumberField`. In a browser without the type, such as `month` in Firefox, the input is a text input and still blocks the submit. ([#957](https://github.com/vase-ui/vase-ui/pull/957))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build.

| Measure                  | 2026.12.5 (B) | 2026.12.6 (B) |
| ------------------------ | ------------: | ------------: |
| Packed                   |     1,005,695 |     1,006,861 |
| Unpacked                 |     4,806,910 |     4,811,043 |
| Vapor sources (unpacked) |     2,361,315 |     2,364,318 |
| Raw                      |     2,365,532 |     2,367,921 |
| gzip                     |       780,146 |       781,023 |
| Brotli                   |       680,388 |       681,224 |

## 2026.12.5

Same Base UI release and commit as 2026.12.4.

### Added

- The toast option `initialFocus` moves the focus into the toast when its root shows. The focus goes to the element with `autofocus` in the toast, else to its enabled `Toast.Close`, else to the root. When the toast closes or `Toast.Viewport` unmounts with the focus in the toast, the focus returns to the element that had it before. This also applies while other toasts are open. Use it only for a toast that answers an action of the user and needs an answer. ([#953](https://github.com/vase-ui/vase-ui/pull/953))

### Fixed

- In `Combobox` and `Autocomplete`, the highlight stays on its item when items come or go before it. When the highlighted item goes, no item has the highlight, unless `autoHighlight` is `'always'`. At a refetch, an item keeps its element and its highlight when the root knows a primitive ID for it. The ID is the `getValue` of `createItems()`, the result of `itemToStringValue`, or a primitive `value` of a `{ value, label }` item. In a list of groups, key each item in the `v-for` of its group by this ID. ([#950](https://github.com/vase-ui/vase-ui/pull/950))
- With `autoHighlight: 'always'`, `Autocomplete` gives the highlight to the first item when the open list has items and no item has the highlight. This includes items that come after the open, a highlighted item that goes and a pointer that leaves the list. After the pointer leaves, the list does not scroll. A `virtualized` list gives this highlight only at the open and after a typed text. ([#950](https://github.com/vase-ui/vase-ui/pull/950))
- A mouse press can close the last open popup, such as a press outside a `Combobox`. After that press, a popup that opens later closes when the focus leaves it, such as at Tab. ([#952](https://github.com/vase-ui/vase-ui/pull/952))

### Performance

- `Slider`, `Meter`, `Progress`, `NumberField` and the date and time parts share one `Intl` formatter for each locale and options. A mount or a render does not make a new formatter for a locale and options that a part used before. Each cache of formatters, and the cache of item filters, keeps at most 100 entries. Over 6 alternating runs of 10 rounds with the virtual DOM, the median time of `Slider.mount` fell from 117.0 to 113.0 ms in Chromium. In Firefox it fell from 66.0 to 62.1 ms. ([#949](https://github.com/vase-ui/vase-ui/pull/949))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build.

| Measure                  | 2026.12.4 (B) | 2026.12.5 (B) |
| ------------------------ | ------------: | ------------: |
| Packed                   |     1,000,705 |     1,005,681 |
| Unpacked                 |     4,789,757 |     4,806,910 |
| Vapor sources (unpacked) |     2,350,972 |     2,361,315 |
| Raw                      |     2,355,250 |     2,365,532 |
| gzip                     |       776,090 |       780,146 |
| Brotli                   |       677,506 |       680,388 |

## 2026.12.4

Same Base UI release and commit as 2026.12.3.

### Added

- With Vue 3.6.0-rc.19 or later, a bundler that resolves the `vapor` export condition gets the parts as Vapor SFCs. Install TypeScript 5 or 6 so Vue can compile the parts, even in a JavaScript app. The default build still supplies virtual DOM parts for Vue 3.5.46 and later. Imports and types stay the same. See the [composition guide](https://vase-ui.com/handbook/composition#vapor-mode) for interop, Nuxt and Vite setup and the list of Vue limits. ([#932](https://github.com/vase-ui/vase-ui/pull/932))
- `Select` and `Combobox` accept components as item labels and `Value` placeholders. Both export the `ItemLabel` type. `Combobox.Value` also accepts a number as its placeholder. `Toast` accepts components for `title`, `description` and `actionProps.children`. The components receive no props. In a Vapor app, use a Vapor component for rich text without interop. Label functions in a Vapor app need `vaporInteropPlugin`. ([#935](https://github.com/vase-ui/vase-ui/pull/935))

### Changed

- `Toast.Root` has the role `group` for both priorities. `Toast.Viewport` is a non-live region. Temporary messages use `status` for low priority and `alert` for high priority. ([#942](https://github.com/vase-ui/vase-ui/pull/942))

### Fixed

- NVDA can read open toasts in browse mode before and after F6. Announcements use the rendered title and description, including slot text. They omit hidden text and toast controls. An add with the same ID repeats the message. When the last toast closes with focus in the viewport, focus returns to the F6 origin or stays on the viewport. ([#942](https://github.com/vase-ui/vase-ui/pull/942))
- Toasts announce label edits once per Vue update, even at mount. Each image label appears once in the message. A change of focus or a portal move alone does not repeat the message. Server HTML links the default labels and IDs. Portal moves within the document and root replacements preserve keyboard focus and paused timers. If an action loses focus because it becomes hidden or disabled, focus stays in the toast or moves to the viewport. A modal keeps the viewport and announcements available. Tab and leave transitions work in a shadow root. ([#944](https://github.com/vase-ui/vase-ui/pull/944))
- A click on `Field.Label` still focuses the visible input while `<Suspense>` holds the control, even if Vue replaces the label. In Nuxt, `CheckboxGroup`, `RadioGroup` and `Autocomplete` keep their server IDs at hydration. ([#945](https://github.com/vase-ui/vase-ui/pull/945))
- With `keepMounted`, the Vapor part `NavigationMenu.Content` mounts its children only once on a client-only mount. ([#928](https://github.com/vase-ui/vase-ui/pull/928))
- When `<Suspense>` discards a part before mount, the part releases its `setup` registrations. A pending popup cannot lock page scroll or take focus. Visible parts keep their labels, field values and dimensions. ([#930](https://github.com/vase-ui/vase-ui/pull/930))
- A popup honors a change to `finalFocus` as it closes. A second pointer that leaves the page does not close a popover that the first pointer opened on hover. ([#930](https://github.com/vase-ui/vase-ui/pull/930))
- When a part such as `Collapsible.Panel` or `Tabs.Panel` opens again during its leave transition, its enter transition starts at once. ([#927](https://github.com/vase-ui/vase-ui/pull/927))

### Performance

- `Combobox` renders each match once when a filter removes options. The filter `9` kept 271 of 1,000 options and cut item renders from 542 to 271. Over 15 virtual DOM runs, median filter time fell from 15.92 to 15.14 ms in WebKit. In Chromium it fell from 37.48 to 33.67 ms. ([#931](https://github.com/vase-ui/vase-ui/pull/931))
- With all options inside the list, `Combobox` counts only the options before the highlight for its index. `itemHighlighted` follows document order even after a `<Teleport>` move. With 1,000 options, median time for ArrowDown from option 1 to 2 fell from 2.380 to 1.048 ms. The median covers 20 visits in Chromium with the virtual DOM and a 4× CPU slowdown. ([#938](https://github.com/vase-ui/vase-ui/pull/938))

### Size

The first two rows give the package size. The unpacked package includes the Vapor sources. The last three rows sum the default public entries, each built with Vue as an external module. These sums exclude the Vapor build.

| Measure                  | 2026.12.3 (B) | 2026.12.4 (B) |
| ------------------------ | ------------: | ------------: |
| Packed                   |       477,760 |       999,378 |
| Unpacked                 |     2,424,945 |     4,789,757 |
| Vapor sources (unpacked) |             0 |     2,350,972 |
| Raw                      |     2,330,441 |     2,355,250 |
| gzip                     |       766,725 |       776,363 |
| Brotli                   |       669,179 |       677,506 |

## 2026.12.3

Same Base UI release and commit as 2026.12.2.

### Fixed

- An open `Combobox`, `Autocomplete` or `Menu` can get more rows in one update than fit above or below its anchor. With `max-height: var(--available-height)` and `overflow: auto`, the list now flips to the side with more room and scrolls. A popup also chooses the side with more room when its `sideOffset` function increases the gap as the popup grows taller. In 2026.12.2, both could stay on the side with less room. These fixes apply when the popup can flip but cannot shift across its anchor. When text wraps at `--anchor-width`, a popup still flips if only the opposite side has room. With `collisionAvoidance.fallbackAxisSide` set to `'start'` or `'end'`, a list that outgrows both sides still moves to the other axis. ([#921](https://github.com/vase-ui/vase-ui/pull/921))

### Size

The first two rows give the package size. The last three sum the sizes of the public entries, each built with Vue as an external module.

| Measure  | 2026.12.2 (B) | 2026.12.3 (B) |
| -------- | ------------: | ------------: |
| Packed   |       480,044 |       479,446 |
| Unpacked |     2,424,386 |     2,424,945 |
| Raw      |     2,327,337 |     2,330,941 |
| gzip     |       765,766 |       766,980 |
| Brotli   |       668,237 |       669,254 |

## 2026.12.2

Same Base UI release and commit as 2026.12.1.

### Fixed

- During its leave transition, `Toast.Root` gets `inert` and cannot take focus. Tab and Shift+Tab skip it after a close or when the root unmounts while the toast stays open. The selector `[inert]` on `Toast.Root` now matches both a toast over the provider's `limit` and a toast in its leave. To style only toasts over the `limit`, bind a class from `toast.limited` and select that class. On `[inert]`, `display: none`, `visibility: hidden` or `transition: none` stops or hides the leave. A leave rule with `:not([inert])` also skips the toast. ([#917](https://github.com/vase-ui/vase-ui/pull/917))
- A list with `max-height: var(--available-height)` now flips to the side with more room when it reaches that limit after it opens. For example, a `Combobox`, `Autocomplete` or `Menu` can get more rows after it opens. The same rule applies to `max-width: var(--available-width)` for a list to the left or right of its anchor. If `collisionAvoidance.fallbackAxisSide` is not `'none'`, a popup that outgrows both sides of its axis moves to the other axis. A popup that opens at that size already does this. A popup that fits with less than 1 px to spare now flips if the opposite side has room. These changes apply when the popup can flip and cannot shift across its anchor. ([#918](https://github.com/vase-ui/vase-ui/pull/918))

### Size

The first two rows give the package size. The last three sum the sizes of the public entries, each built with Vue as an external module.

| Measure  | 2026.12.1 (B) | 2026.12.2 (B) |
| -------- | ------------: | ------------: |
| Packed   |       480,012 |       480,697 |
| Unpacked |     2,424,045 |     2,424,386 |
| Raw      |     2,325,910 |     2,327,337 |
| gzip     |       765,148 |       765,766 |
| Brotli   |       667,806 |       668,237 |

## 2026.12.1

Same Base UI release and commit as 2026.12.0.

### Fixed

- A screen reader no longer announces an open toast with `priority: 'high'` again when the focus leaves the toast viewport. A move of the focus is no new event. Before 2026.12.1, it announced each such toast again. A screen reader still announces such a toast when `add()` adds it, when `add()` gets the `id` of the open toast, and when `update()` changes its `title` or `description`. An `update()` that changes only `priority` announces nothing. ([#910](https://github.com/vase-ui/vase-ui/pull/910))
- A press can give a toast with `priority: 'high'` the focus while the keyboard focus is not in the viewport. A screen reader then announces a change of its text one time. Before 2026.12.1, it announced the change two times. While the toast keeps that focus, a screen reader announces the other toasts as before. It also announces an `add()` with the `id` of the toast and the same text. ([#912](https://github.com/vase-ui/vase-ui/pull/912))
- When a toast that the keyboard reached without F6, for example with Tab, closes and no other toast can take the focus, the focus goes back to the element that had it before the focus came into the viewport. The page does not scroll. Before 2026.12.1, the focus went to `<body>`. It still goes to `<body>` when no element had the focus, or when that element is gone or cannot take it. Another toast that can take the focus still comes first. F6 works as before: the focus goes back to the element that had it before F6. ([#913](https://github.com/vase-ui/vase-ui/pull/913))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.12.0 (B) | 2026.12.1 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,325,179 |     2,325,910 |
| gzip    |       764,868 |       765,148 |
| Brotli  |       667,527 |       667,806 |

## 2026.12.0

Same Base UI release and commit as 2026.11.15.

### Fixed

- A toast with `priority: 'high'` is announced again to a screen reader when `add()` gets the `id` of an open toast. This holds when the text is the same, for example the same error after a second try, and when the focus is in the toast viewport. A screen reader announces it once. Before, such an `add()` with the same text was silent. `update()` still announces a changed `title` or `description`, and announces nothing when no text changes. The toast stays the same element, so its focus and its action do not change. A toast of low priority that comes again stays silent. ([#909](https://github.com/vase-ui/vase-ui/pull/909))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.15 (B) | 2026.12.0 (B) |
| ------- | -------------: | ------------: |
| Raw     |      2,324,535 |     2,325,179 |
| gzip    |        764,579 |       764,868 |
| Brotli  |        667,260 |       667,527 |

## 2026.11.15

Same Base UI release and commit as 2026.11.14.

### Fixed

- A popup no longer logs "ResizeObserver loop completed with undelivered notifications." in each frame while its anchor moves or changes size. This happened to a `Combobox` or `Autocomplete` in a `Dialog` that still animates, and to a `Menu`, `Select`, `Popover` or `Tooltip`, when the popup was as high as the space under its anchor (`max-height: var(--available-height)`). It also happened when the anchor resized and another `ResizeObserver` watched an element of the popup that took its size from a size variable, for example a `ScrollArea` in a multiple `Combobox` whose chips wrap. The popup still moves in the frame of the change. After a resize of the anchor, `--anchor-width`, `--anchor-height`, `--available-width` and `--available-height` can follow one frame later. ([#904](https://github.com/vase-ui/vase-ui/pull/904))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.14 (B) | 2026.11.15 (B) |
| ------- | -------------: | -------------: |
| Raw     |      2,317,641 |      2,324,535 |
| gzip    |        762,035 |        764,579 |
| Brotli  |        665,067 |        667,260 |

## 2026.11.14

Same Base UI release and commit as 2026.11.13.

### Fixed

- A popup now stays open when `element.focus()` moves focus outside it or F6 moves focus to a toast, as in Base UI. From 2026.11.2 through 2026.11.13, these moves could close `Popover`, `Menu`, `Select`, or `ContextMenu`. They could also close a `Dialog` or `Drawer` with `modal` set to `false`. Tab or Shift+Tab out of a non-modal popup and a press outside still close it by default. So does a focus move from the trigger to an outside element, even by script. The same holds for the input that controls a `Combobox` or `Autocomplete`. ([#902](https://github.com/vase-ui/vase-ui/pull/902))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.13 (B) | 2026.11.14 (B) |
| ------- | -------------: | -------------: |
| Raw     |      2,310,730 |      2,317,641 |
| gzip    |        759,593 |        762,035 |
| Brotli  |        662,588 |        665,067 |

## 2026.11.13

Same Base UI release and commit as 2026.11.12.

### Fixed

- A press on a toast, or on another live region or alert, no longer closes the `Dialog` or `Drawer` under it. This holds when `modal` is `true` (the default) or `'trap-focus'`. It holds for a mouse press, a touch, and Enter or Space on a button of the toast. Base UI does the same for `modal` `true`. From 2026.11.2 to 2026.11.12, such a press closed the popup, with the reason `outside-press`. This happened when the toast viewport was in the page before the popup opened. A `Popover`, a `Menu`, a `Select`, a `Combobox`, a `ContextMenu`, and a `Dialog` or a `Drawer` with `modal` `false` still close at such a press. ([#900](https://github.com/vase-ui/vase-ui/pull/900))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.12 (B) | 2026.11.13 (B) |
| ------- | -------------: | -------------: |
| Raw     |      2,308,194 |      2,310,730 |
| gzip    |        758,684 |        759,593 |
| Brotli  |        661,791 |        662,588 |

## 2026.11.12

Same Base UI release and commit as 2026.11.11.

### Fixed

- A key that opens a `Menu`, a submenu or a `Menubar` menu highlights an item again: the first item, or the last item for Up Arrow. From 2026.11.2 to 2026.11.11, no item was highlighted in two cases. In the first case, the parent holds `open` (`v-model:open`, or `:open` with `@update:open`). In the second case, Down Arrow or Up Arrow opens a kept popup (`keepMounted`) again. A menu that owns `open` and unmounts its popup at the close did not fail. ([#896](https://github.com/vase-ui/vase-ui/pull/896))
- Enter and Space on the trigger of a submenu that a press opened close the submenu. The focus stays on the trigger, or in the filter input of a menu with a filter. Before 2026.11.12, these keys left the submenu open. ([#896](https://github.com/vase-ui/vase-ui/pull/896))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.11 (B) | 2026.11.12 (B) |
| ------- | -------------: | -------------: |
| Raw     |      2,307,747 |      2,308,194 |
| gzip    |        758,535 |        758,684 |
| Brotli  |        661,600 |        661,791 |

## 2026.11.11

Same Base UI release and commit as 2026.11.10.

### Added

- Add `focusableWhenDisabled` to `Select.Trigger`. With `disabled` and this prop, the trigger keeps its tab stop and focus, and has `aria-disabled="true"` with no `disabled`. This holds when `Select.Root` or `Field.Root` is disabled. The trigger ignores a press, its label, Enter, Space, the arrow keys and typed keys, so it does not open. A leave by Tab, or a press outside an open popup, does not touch its `Field`. The trigger does not match `:disabled`, so style it with `[aria-disabled="true"]`. Inside a disabled `<fieldset>`, the native disabled state wins. ([#892](https://github.com/vase-ui/vase-ui/pull/892))

### Changed

- The popup and the backdrop of every popup family render their content in the update after the one that shows the element. So `onMounted` of a child runs in a shown element and reads its layout. A JavaScript `enter` hook of the `<Transition>` runs before the content mounts. Before 2026.11.11, the content was in the element at that call. `Select.Popup` and `Select.Backdrop` do the same when they mount open. The popup families are Dialog, Alert Dialog, Drawer, Popover, Menu, Context Menu, Menubar, Tooltip, Preview Card, Combobox, Autocomplete, Navigation Menu, Date Picker, Date Range Picker and Time Picker. ([#893](https://github.com/vase-ui/vase-ui/pull/893))

### Fixed

- `Drawer.Popup` and `Drawer.Backdrop` keep their element mounted with `v-show` through a leave, as Dialog, Popover, Menu and the other popups do. An open during the leave keeps the same popup and backdrop. A CSS transition goes back from where it is and does not start again. A swipe, the snap points and nested drawers keep their behavior. The popup renders its content once per open and unmounts it after the leave. A `<Transition>` around `Drawer.Popup` or `Drawer.Backdrop` needs no `appear`; with JavaScript hooks, `appear` runs the enter hooks twice. You can remove `appear` from it. ([#890](https://github.com/vase-ui/vase-ui/pull/890))
- Seven `ResizeObserver` callbacks measure in the next frame. They belong to `Toast.Content`, `Drawer.Popup`, `Drawer.Viewport`, `ScrollArea.Root`, `Tabs.Indicator`, `Resizable.Root` and the `Viewport` of Popover, Menu, Tooltip, Preview Card and Navigation Menu. So content that grows late no longer fires "ResizeObserver loop completed with undelivered notifications" in Chromium, Firefox or WebKit. With a `Viewport`, a popup above or left of its trigger sits at the edge of its positioner that faces the trigger. So late growth expands away from the trigger and does not overlap it. ([#891](https://github.com/vase-ui/vase-ui/pull/891))
- A child that calls `focus()` in `onMounted`, or a directive that does it in `mounted`, moves the focus into a popup again. This holds in every popup family and in `Select`. A hidden element takes no focus. Before 2026.11.11, the popup had `display: none` while its content mounted, or its positioner had `visibility: hidden` until its first place. A positioner that has no place yet now has `opacity: 0` and `pointer-events: none` at `position: fixed; left: 0; top: 0`. So a `focus()` inside it lands, and the page does not scroll. The default `initialFocus` keeps a focus that a child already moved into the popup, as Base UI does. At the close, the focus returns to the element that had it before the open. ([#893](https://github.com/vase-ui/vase-ui/pull/893))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.10 (B) | 2026.11.11 (B) |
| ------- | -------------: | -------------: |
| Raw     |      2,280,123 |      2,307,747 |
| gzip    |        749,971 |        758,535 |
| Brotli  |        654,497 |        661,600 |

## 2026.11.10

Same Base UI release and commit as 2026.11.9.

### Fixed

- Preview Card, Combobox (and Autocomplete) and Navigation Menu keep their popup and backdrop mounted with `v-show` through a leave. Dialog, Popover, Menu, Select and Tooltip already do the same. An open during the leave keeps the same popup and backdrop. A CSS transition goes back from where it is and does not start again. The popup renders its content once per open and unmounts it after the leave. Combobox and Autocomplete keep the list and the input text of the last open while the popup leaves. These popups need no `appear` on `<Transition>`; with JavaScript hooks, `appear` runs the enter hooks twice. You can remove `appear` from `<Transition>` on these popups and backdrops. ([#884](https://github.com/vase-ui/vase-ui/pull/884), [#885](https://github.com/vase-ui/vase-ui/pull/885), [#886](https://github.com/vase-ui/vase-ui/pull/886))
- With no `ScrollArea.Content`, `ScrollArea.Viewport` measures again when its direct children change or grow, and when its direct text changes. A viewport whose content grows after the mount becomes a tab stop (`tabindex="0"`) when it overflows and holds no tab stop. Before 2026.11.10, it kept `tabindex="-1"`. Measurements run at most once a frame. ([#887](https://github.com/vase-ui/vase-ui/pull/887))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.9 (B) | 2026.11.10 (B) |
| ------- | ------------: | -------------: |
| Raw     |     2,275,651 |      2,280,123 |
| gzip    |       748,578 |        749,971 |
| Brotli  |       653,687 |        654,497 |

## 2026.11.9

Same Base UI release and commit as 2026.11.8.

### Added

- Add `focusableWhenDisabled` to `Toggle` and `Switch`. With `disabled` and this prop, the control keeps its tab stop and focus, and has `aria-disabled="true"` with no `disabled`. It ignores presses, its label, Space and Enter, and Enter submits no form. Such a `Switch` enters no form data, does not make the form invalid as `required`, and does not touch its `Field` at blur. `Field.Root` clears its custom validity message while a control is barred and restores it when the control leaves that state. In a `ToggleGroup` where every toggle is disabled, the tab stop goes to the first focusable toggle. Inside a disabled `<fieldset>`, the native disabled state wins. ([#880](https://github.com/vase-ui/vase-ui/pull/880))

### Fixed

- A popup returns the focus once, after the update of its close, so `finalFocus` and the trigger are in the document and not `inert`. A popup that opens from inside another popup in one task takes the return targets of that popup. When a Dialog opens from a modal Dialog button or a Menu item, its close focuses the first popup's trigger, not `<body>`. Combobox returns the focus through the same code. A test that checks the focus in the same task as a close sees the popup focused, because the return runs after the update. ([#881](https://github.com/vase-ui/vase-ui/pull/881))
- A Combobox that closes and opens again in one task moves no focus to `finalFocus`. ([#879](https://github.com/vase-ui/vase-ui/pull/879))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.8 (B) | 2026.11.9 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,254,190 |     2,275,651 |
| gzip    |       741,607 |       748,578 |
| Brotli  |       647,384 |       653,687 |

## 2026.11.8

Same Base UI release and commit as 2026.11.7.

### Fixed

- After an arrow key, Home or End in a `Tabs.List` that scrolls, the whole focused tab shows by the least scroll. This holds in Chromium, Firefox and WebKit, and reads the `scroll-padding` of the list and the `scroll-margin` of the tab. The page scrolls only when the tab is out of view, by the least distance. You can remove your own `scrollIntoView()` at the focus of a tab. ([#868](https://github.com/vase-ui/vase-ui/pull/868))
- A `ScrollArea.Viewport` that can scroll has `tabindex="0"` only while its content holds no tab stop. Else it has `tabindex="-1"`. A disabled, hidden or inert control, or a control with a negative `tabindex`, is not a tab stop. So Tab goes straight to a control inside it, and a dialog gives its first focus to that control. Your own `tabindex` on the viewport wins. In Firefox, no key scrolls from a text field, so give the viewport `tabindex="0"` when its content holds only text fields. ([#869](https://github.com/vase-ui/vase-ui/pull/869))
- After a form reset with no edit, a `<textarea>` in the `element` slot of `Input`, `Combobox.Input` or `Autocomplete.Input` shows the value that holds. The same holds after a reset whose value the parent refuses, and for a `<textarea>` in a Combobox popup. Before 2026.11.8, the native reset left the `<textarea>` empty. ([#870](https://github.com/vase-ui/vase-ui/pull/870))
- `Select.List`, `Select.Popup` when it is the listbox, `Combobox.List` and `Autocomplete.List` take the accessible name of their control. This holds for both `listbox` and `grid` roles. The control is `Select.Trigger`, the input of Combobox or Autocomplete, or `Combobox.Trigger` when the input is in the popup. The list takes `aria-labelledby` of the control (or its label parts), else its `aria-label`, else a native `Field.Label`. Your own `aria-label` or `aria-labelledby` on the list, also a blank one, wins. If your code copies the name of the control onto the list, you can remove it. ([#876](https://github.com/vase-ui/vase-ui/pull/876))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.7 (B) | 2026.11.8 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,244,077 |     2,254,190 |
| gzip    |       739,483 |       741,607 |
| Brotli  |       645,658 |       647,384 |

## 2026.11.7

Same Base UI release and commit as 2026.11.6.

### Fixed

- While a modal Select, Menu (Menubar, Context Menu), Popover or Combobox (Autocomplete) is open, its fixed element takes the computed `z-index` of its positioner. On a page with a `z-index` scale, a press outside closes only the frontmost popup, and a Dialog control under it takes no press. While the popup is open, an element with a lower `z-index` than its positioner gets no pointer, the same as the rest of the page. Give the `z-index` to the positioner. A page with no `z-index` does not change. ([#864](https://github.com/vase-ui/vase-ui/pull/864))
- After a mouse, touch or pen press, a focus that a popup or a list gives by script does not match `:focus-visible`. This applies to the first focus, each item under the pointer and the trigger after the close, except fields that take text. After a key, the focus shows the ring in Select, Menu, Popover, Combobox, Dialog and the other families on the popup layer. ([#865](https://github.com/vase-ui/vase-ui/pull/865))
- Dialog, Alert Dialog, Drawer, Popover, Menu, Select and Combobox read a `finalFocus` element or function after the update of the close. So `finalFocus` finds each element that the update renders, and each element that was `inert` while the popup was open. ([#865](https://github.com/vase-ui/vase-ui/pull/865))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.6 (B) | 2026.11.7 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,234,874 |     2,244,077 |
| gzip    |       736,334 |       739,483 |
| Brotli  |       642,847 |       645,658 |

## 2026.11.6

Same Base UI release and commit as 2026.11.5.

### Fixed

- Content inside an open modal popup stays interactive beside a live region, an alert or a popup in place. This includes `Autocomplete.Empty`, `Toast.Viewport` and a plain `aria-live` element. An element with `aria-live="off"` announces nothing, so the modal layer hides it with the page. ([#857](https://github.com/vase-ui/vase-ui/pull/857))
- A controlled `Input`, `Combobox.Input` or `Autocomplete.Input` keeps its caret when the page changes the value in its own `input` listener. ([#857](https://github.com/vase-ui/vase-ui/pull/857))
- With a reduced-motion rule such as `* { transition-duration: 0.01ms !important }`, a mouse press on an unfocused Select trigger opens the Select, and it stays open. An item-aligned Select shows its selected item in the first frame. In WebKit, Menu, Combobox and Popover take their first focus. ([#859](https://github.com/vase-ui/vase-ui/pull/859))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.5 (B) | 2026.11.6 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,229,831 |     2,234,874 |
| gzip    |       734,699 |       736,334 |
| Brotli  |       641,240 |       642,847 |

## 2026.11.5

Same Base UI release and commit as 2026.11.4.

### Fixed

- Field: after a native form reset, the field has the value that holds when the parent answers. That is the value of the reset, or the value that the parent controls and keeps. So the value of the field, its dirty state and the value that `validate` gets are the value that the control shows. This applies to Input, Checkbox, Switch, Radio Group, Checkbox Group, Number Field, Slider, OTP Field, Select, Combobox, Autocomplete, and the date and time fields and pickers. ([#854](https://github.com/vase-ui/vase-ui/pull/854))
- A closed popup with `keepMounted` that opens at another trigger shows at that trigger in the first frame. A CSS transition of its place does not move it across the page. An open popup that moves to another trigger keeps the transition of its place. ([#854](https://github.com/vase-ui/vase-ui/pull/854))
- A button part with a component in `as` or with the `element` slot has `type="button" role="button" tabindex="0"` in the server HTML. A disabled part has `tabindex="-1"`, `aria-disabled="true"` and `disabled`, or `tabindex="0"` and `aria-disabled="true"` with `focusableWhenDisabled`. At the mount, a `<button>` keeps its `type`, and another element keeps its `role` and `tabindex`. So Tab reaches the part before the hydration. ([#855](https://github.com/vase-ui/vase-ui/pull/855))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.4 (B) | 2026.11.5 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,226,075 |     2,229,831 |
| gzip    |       733,686 |       734,699 |
| Brotli  |       640,441 |       641,240 |

## 2026.11.4

Same Base UI release and commit as 2026.11.3.

### Changes that you must make

These rules hold for the popup and the backdrop of Dialog, Alert Dialog, Popover, Menu, Context Menu, Menubar, Tooltip, Date Picker, Date Range Picker and Time Picker:

- Remove `appear` from a `<Transition>` around a popup or a backdrop. The element shows one update after its mount, so the enter runs with no `appear`. With `appear` and JavaScript hooks, a virtual DOM app calls `before-enter`, `enter` and `after-enter` two times. The demos of these families have no `appear`. ([#847](https://github.com/vase-ui/vase-ui/pull/847), [#848](https://github.com/vase-ui/vase-ui/pull/848))
- The content of a popup unmounts at the end of its leave, not at the close. ([#847](https://github.com/vase-ui/vase-ui/pull/847))
- A JavaScript `enter` hook that starts from fixed keyframes, such as `opacity: [0, 1]`, jumps at an open during the leave. Give the closed style in the style sheet, and animate from the current style. ([#847](https://github.com/vase-ui/vase-ui/pull/847))
- After a close, the `payload` of the default slot of the root is the payload of the last render while the root was open. So the popup that leaves keeps its content when the parent clears the trigger. ([#847](https://github.com/vase-ui/vase-ui/pull/847))
- A popup or a backdrop that leaves has `inert` and no `hidden`. A closed part with `keepMounted` has `hidden` and `inert`. ([#847](https://github.com/vase-ui/vase-ui/pull/847))

### Changed

- The popup and the backdrop of the families above render their content from the update after their mount. So each item of a `v-for` in a popup renders one time at an open, not two times. ([#849](https://github.com/vase-ui/vase-ui/pull/849))

### Fixed

- In the families above, an open during the leave of a popup keeps the same popup and backdrop, and a CSS transition goes back from where it is. The popup does not fade out and fade in again. An open by another trigger moves the same popup to that trigger, with the payload of that trigger. ([#847](https://github.com/vase-ui/vase-ui/pull/847))
- A popup takes the focus at each open, also after a close and an open in one task. A close that moves no focus, such as with `finalFocus` false, takes the focus out of the popup that leaves. ([#847](https://github.com/vase-ui/vase-ui/pull/847))
- The viewport of Popover, Menu and Tooltip measures the popup when it shows. So a positioner that takes the size variables has the size of the popup at the first open. ([#847](https://github.com/vase-ui/vase-ui/pull/847))
- Menu: the `element` slot of `Menu.Popup` renders while a submenu leaves. A parent menu leaves at its close after its submenu unmounted during its leave. ([#847](https://github.com/vase-ui/vase-ui/pull/847), [#849](https://github.com/vase-ui/vase-ui/pull/849))
- Tooltip, Popover, Preview Card, Navigation Menu and Menu: a pointer that leaves the trigger away from the popup closes it after `closeDelay` only. The safe triangle to the popup starts at the last point of the pointer on the trigger. ([#844](https://github.com/vase-ui/vase-ui/pull/844))
- At the first open, a positioner with a CSS transition of its place shows at its place. It does not move in from the top left of the page, and it needs no `[data-instant]` rule. A popup that flips at its first place enters from its final side. ([#849](https://github.com/vase-ui/vase-ui/pull/849))
- A popup takes its first focus after the update of its open, when the attributes of its children are final. So a busy Alert Dialog gives the focus to a Cancel button that becomes focusable at its mount. ([#850](https://github.com/vase-ui/vase-ui/pull/850))
- Combobox: a form reset gives the text the label of the value that holds after the reset. When the parent controls the value and keeps it, the text is the label of that value. For the text, the reset emits only `update:inputValue`, and no change event. ([#850](https://github.com/vase-ui/vase-ui/pull/850))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.3 (B) | 2026.11.4 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,215,642 |     2,226,075 |
| gzip    |       729,700 |       733,686 |
| Brotli  |       636,637 |       640,441 |

## 2026.11.3

Same Base UI release and commit as 2026.11.2.

### Changed

- Menu, Select and Combobox check the visibility of the items only up to the item that they need: at an open, a filter, a key, a release, a pointer move and a scroll arrow. A long list does less work, and the result does not change. ([#834](https://github.com/vase-ui/vase-ui/pull/834))

### Fixed

- Drawer: each popup has `--drawer-frontmost-height` while the frontmost drawer has a height, and the frontmost drawer gives its own height. So with the CSS of the Drawer page, the frontmost drawer of a stack and a single drawer follow a swipe. A popup has `--drawer-height` only while it has a height, so a drawer below a nested drawer keeps its height at the open and the close of the nested drawer. ([#837](https://github.com/vase-ui/vase-ui/pull/837))
- The README, the package description and the parity page give 37 Base UI components: one for each component page of the Base UI docs. Base UI shows the parts of Radio on its Radio Group page. ([#836](https://github.com/vase-ui/vase-ui/pull/836))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.2 (B) | 2026.11.3 (B) |
| ------- | ------------: | ------------: |
| Raw     |     2,215,691 |     2,215,642 |
| gzip    |       729,703 |       729,700 |
| Brotli  |       636,542 |       636,637 |

## 2026.11.2

Same Base UI release and commit as 2026.11.0: Base UI 1.9.0, with later Base UI changes through `315eba7a` (2026-11-13).

The rules below hold for each family. The family list after them gives only what the rules do not say.

### Changes that you must make

#### Rules for each family

- Vue: the peer range of `vue` is `^3.5.46 || ^3.6.0-0`. On Vue 3.5, use 3.5.46 or later. ([#762](https://github.com/vase-ui/vase-ui/pull/762))
- Components: import each part from its namespace, such as `Dialog.Root`, or as the component of a family with one part, such as `Checkbox`. The flat components, such as `DialogRoot`, are removed. The types have two names: `Dialog.Root.Props` and `DialogRootProps`. ([#704](https://github.com/vase-ui/vase-ui/pull/704))
- Element: the `#render` slot is the `element` slot. Its scope is `{ props, elementRef, state }`. Bind `v-bind="props"` and `:ref="elementRef"` on your element. ([#714](https://github.com/vase-ui/vase-ui/pull/714))
- `as` takes a tag or a component on each part that renders an element, and the `element` slot wins over it. A native form control, a form element, a native label and an image have no `as`, such as `Input`, `Checkbox`, `Fieldset.Root`, `Field.Label` and `Avatar.Image`. A part that renders another part or no element also has no `as`. ([#714](https://github.com/vase-ui/vase-ui/pull/714))
- A template ref of a part has `element`, the native element of the part. ([#714](https://github.com/vase-ui/vase-ui/pull/714))
- `nativeButton` and `nativeLabel` are removed. A part reads its element. An element that is not a native button gets `role="button"`, a tab stop, and a click from Enter and Space. ([#699](https://github.com/vase-ui/vase-ui/pull/699))
- `stateClass` and `stateStyle` are removed. Bind `class` and `style`, or select the state in CSS. ([#662](https://github.com/vase-ui/vase-ui/pull/662))
- The constants of attribute names, `*DataAttributes` and `*CssVariables`, are removed. Write each name as text. The page of each component lists its attributes and CSS variables.
- A data attribute is removed where CSS or ARIA gives the same state on the same element. Use the selector in its place:

  | Removed                                                           | Selector                                                                                                   |
  | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
  | `data-disabled`                                                   | `:disabled`, or `[aria-disabled="true"]` on an element that is not a form control                          |
  | `data-popup-open`, `data-panel-open`                              | `[aria-expanded="true"]`                                                                                   |
  | `data-selected`, `data-pressed`, `data-checked`, `data-unchecked` | `[aria-selected="true"]`, `[aria-pressed="true"]`, `:checked`, `:not(:checked)`                            |
  | `data-readonly`, `data-required`, `data-invalid`                  | `:read-only` or `[aria-readonly="true"]`, `:required` or `[aria-required="true"]`, `[aria-invalid="true"]` |
  | `data-orientation`                                                | `[aria-orientation]`                                                                                       |
  | `data-focused`                                                    | `:focus`, `:focus-visible` or `:focus-within`                                                              |

- The `focused` state is removed. Use `:focus-visible` and `:focus-within`. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- Animation: `data-starting-style`, `data-ending-style`, the `transitionStatus` state, `openChangeComplete`, the `unmount` action and `preventUnmountOnClose()` are removed. Put the part in a `<Transition>`, and use its classes and hooks. ([#733](https://github.com/vase-ui/vase-ui/pull/733))
- A popup and a backdrop are in the DOM only while they are open or in their leave. `data-open` and `data-closed` of these parts are removed. A closed part with `keepMounted` has `hidden` and `inert`. ([#720](https://github.com/vase-ui/vase-ui/pull/720))
- `actionsRef` and each `Actions` type are removed. The template ref of a root has the methods, such as `close()` of a popup root and `validate()` of `Form` and `Field.Root`. ([#733](https://github.com/vase-ui/vase-ui/pull/733))
- `v-model` binds the value of each part. Replace `v-model:value`, `v-model:checked`, `v-model:pressed` and `v-model:layout` with `v-model`. In a render function, use `modelValue` and `update:modelValue`. The other models keep their names, such as `v-model:open`. ([#666](https://github.com/vase-ui/vase-ui/pull/666))
- A model that is not `undefined` is the value at each moment. While the model is `undefined`, the part owns the value, and it keeps its last value. A change between the two gives no warning. ([#664](https://github.com/vase-ui/vase-ui/pull/664))
- The details of a change have `reason`, `event`, `cancel()` and `isCanceled`. The open change of a popup root also has `allowPropagation()`, `isPropagationAllowed` and `trigger`. The value change of Combobox and Autocomplete also has `allowPropagation()` and `isPropagationAllowed`. The other details have none of these three members. ([#713](https://github.com/vase-ui/vase-ui/pull/713))
- `event.preventVaseUIHandler()` is removed. Call `details.cancel()` to stop a change. To stop a native event before the part gets it, call `event.stopPropagation()` in a capture listener on the part. ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- An attribute with the value `undefined` removes the value that the part gives it, such as `:aria-labelledby="undefined"`. A blank value replaces the value of the part. ([#695](https://github.com/vase-ui/vase-ui/pull/695))
- A prop that HTML names has the name of HTML: `readonly`, `autocomplete`, `autofocus` and `inputmode` replace `readOnly`, `autoComplete`, `autoFocus` and `inputMode`. The state key `readOnly` is `readonly`. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- The props `minDate`, `maxDate`, `minTime` and `maxTime` are `min` and `max`. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Locale: a part with no `locale` uses the locale of the nearest `LocaleProvider`, else `en-US`, on the server and in the browser. No part uses the locale of the browser. ([#707](https://github.com/vase-ui/vase-ui/pull/707))
- Text direction: a part reads the direction of its own element (`dir` or CSS `direction`). ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- Native form reset: an uncontrolled control gets the `default*` value that it has at the reset. A controlled control gets its `v-model` value of the mount. The reset emits only the `update:*` events of the models, and no change event. ([#763](https://github.com/vase-ui/vase-ui/pull/763))
- OTP Field, Slider, Resizable, the date and time fields and the pickers have no change reason `none`. ([#701](https://github.com/vase-ui/vase-ui/pull/701), [#703](https://github.com/vase-ui/vase-ui/pull/703), [#712](https://github.com/vase-ui/vase-ui/pull/712), [#719](https://github.com/vase-ui/vase-ui/pull/719))
- In a `Field`, a control writes your `aria-describedby` ids first, then the ids of the field, each id one time. Give `null` to write no `aria-describedby`. ([#763](https://github.com/vase-ui/vase-ui/pull/763))
- Number Field, OTP Field, Combobox, Autocomplete, the date and time fields and `Toolbar.Input` take no text that the user typed before the hydration. They take no form state that the browser restores. ([#718](https://github.com/vase-ui/vase-ui/pull/718))
- A portal part renders no element, so it has no `as`. `container` is `to`: a CSS selector, an element or a shadow root. A `to` of `null` renders nothing. ([#687](https://github.com/vase-ui/vase-ui/pull/687))
- The handle of a popup has no `store`. ([#720](https://github.com/vase-ui/vase-ui/pull/720))
- In a `Viewport` of Popover, Preview Card and Tooltip, key the content by the `triggerId` of the slot in a `<Transition>`. `data-current` and `data-previous` are removed. ([#720](https://github.com/vase-ui/vase-ui/pull/720))

#### Entry points and types

- `@vase-ui/vue/direction-provider`: set `dir` on `<html>` or on an element around the parts. For a server render, give `Slider.Root` its own `dir`. In place of `useDirection()`, use `:dir(rtl)` in CSS or `getComputedStyle(element).direction` in a listener. ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- `@vase-ui/vue/merge-props`: import `mergeProps` from `vue`. It joins `class`, merges `style` and calls each listener of the same name, in the order of the arguments. For `mergePropsN(sets)`, call `mergeProps(...sets)`. For `mergeClassNames(a, b)`, use `normalizeClass([a, b])` or `:class="[a, b]"`. `makeEventPreventable` has no other form: call `details.cancel()`. ([#745](https://github.com/vase-ui/vase-ui/pull/745))
- `@vase-ui/vue/use-render`: build a component with `useElement` of `@vase-ui/vue/use-element`, `mergeProps(own, useAttrs())` of Vue and an `element` slot. The template of the component holds the tag and the state attributes. ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- `@vase-ui/vue/use-forward-props`: a wrapper declares only its own props. A wrapper that declares a Boolean prop or a model of the part gives it the default `undefined`. ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- `@vase-ui/vue/unstable-use-media-query`: use `@media` in CSS, or `window.matchMedia()` with its `change` event in `onMounted`. ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- `@vase-ui/vue/types` exports `ChangeEventDetails<Reason, E>`, `GenericEventDetails<Reason, E>` and `ElementSlotProps<State>`. `VaseUIChangeEventDetails` is `ChangeEventDetails`, and `VaseUIGenericEventDetails` is `GenericEventDetails`. `HTMLProps`, `ComponentRenderFn` and `VaseUIEvent` are removed. ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- These types are removed, also in their namespace forms: `TextDirection`, `ForwardedProps`, `AutocompleteItemValue`, `AutocompleteRootSetupProps`, `FieldValidityData`, `FieldsetLegendState`, `FormState`, `FormSubmitEventDetails`, `FormSubmitEventReason`, `MenuParent`, the five state types of Meter, `ScrollAreaCornerState`, `Coords`, `HiddenState`, `OverflowEdges`, `Size`, `ResizablePanelSize`, `SliderValueProps` and `SliderRootChangeEventCustomProperties`. The value `toastRootStateAttributesMapping` is removed.

#### Each family

- Accordion and Collapsible: a panel has no `data-open` and no `data-closed`: use `:not([hidden])` and `[hidden]`. `Collapsible.Root` has no `data-closed`: use `:not([data-open])`. No part has `data-index`, and the state has no `hidden`, `index` or `orientation`. ([#716](https://github.com/vase-ui/vase-ui/pull/716))
- Accordion and Collapsible: a panel writes `--collapsible-panel-height` and `--collapsible-panel-width`, or the two `--accordion-panel-*` variables, before each close and at the start of each open. Use them in the classes of the `<Transition>`. An open panel does not animate at the mount. ([#716](https://github.com/vase-ui/vase-ui/pull/716))
- Accordion and Collapsible: a closed panel with `keepMounted` has `hidden` and `inert`. A closed panel with `hiddenUntilFound` stays in the DOM, with `hidden="until-found"` and no `inert`. ([#716](https://github.com/vase-ui/vase-ui/pull/716))
- Accordion: without `multiple`, the close of an item gives `[]`. ([#716](https://github.com/vase-ui/vase-ui/pull/716))
- Alert Dialog and Dialog: the viewport stays in the DOM while its popup leaves. Select it with `:has(> .v-leave-active)`. The template ref of the root has `close()` only. ([#733](https://github.com/vase-ui/vase-ui/pull/733))
- Alert Dialog and Dialog: `open(null)` of the handle opens the dialog with no trigger and no warning. `open()` with an `id` that no trigger has does the same. ([#733](https://github.com/vase-ui/vase-ui/pull/733))
- Alert Dialog, Dialog and Drawer: `initialFocus` and `finalFocus` take an element, a boolean or a function. Give the element of a component, such as `popupRef?.element`. ([#733](https://github.com/vase-ui/vase-ui/pull/733))
- Alert Dialog and Dialog: the `id` prop of `Title` and `Description` names the popup. An `id` that the `element` slot writes does not. ([#733](https://github.com/vase-ui/vase-ui/pull/733))
- Autocomplete and Combobox: the root renders a `<div>` that holds the form inputs, and it takes `as`. Put `id` on `Input`, or on `Trigger` when the input is in the popup. The template ref of a root has `close()`, `element` and `inputElement`. ([#737](https://github.com/vase-ui/vase-ui/pull/737))
- Autocomplete and Combobox: `Collection`, `ItemIndicator` and the `items` prop of `Group` are removed. Use `v-for`, and `state.selected` of the default slot of `Item`. ([#737](https://github.com/vase-ui/vase-ui/pull/737))
- Autocomplete and Combobox: the reason `close-press` is removed, with the hidden dismiss buttons. The popup hides no part of the page and traps no focus. ([#737](https://github.com/vase-ui/vase-ui/pull/737))
- Autocomplete and Combobox: `InputGroup` has `[data-popup-open]` in place of `data-pressed`. `Clear` has no `data-visible`: use `:not([hidden])`. `Chip` has `data-disabled` in place of `aria-disabled` and `aria-readonly`. ([#737](https://github.com/vase-ui/vase-ui/pull/737))
- Autocomplete and Combobox: the value goes to the form in `type="hidden"` inputs with the `name`. A visually hidden text input with no name gives the validation and the autofill. Give `autocomplete` to the root for an autofill. In Autocomplete, the visible input has the `name`. ([#737](https://github.com/vase-ui/vase-ui/pull/737))
- Autocomplete and Combobox: a closed trigger has a typeahead only with `items`, or with a popup that `keepMounted` keeps. The popup does not mount before its first open. ([#737](https://github.com/vase-ui/vase-ui/pull/737))
- Avatar: with `keepMounted` on `Avatar.Image`, use a CSS transition on `[data-loading]`. `alt` of `Avatar.Image` stays `""` for `undefined` and `null`. ([#698](https://github.com/vase-ui/vase-ui/pull/698))
- Button: a native `<button>` gets no `tabindex`. Safari then gives a clicked `Button` no focus, as for each native button. Write `tabindex="0"` to get the focus there. ([#699](https://github.com/vase-ui/vase-ui/pull/699))
- Button: a disabled `Button` runs your `pointerdown`, `pointerup`, `keydown` and `keyup` listeners, as a native disabled button does. Its `click` does not reach a listener of an ancestor. ([#699](https://github.com/vase-ui/vase-ui/pull/699))
- Button: with a tag in `as`, the server HTML has `role` and `tabindex`. With the `element` slot, the part writes them at the mount. `:enabled` also selects a button with `aria-disabled="true"`: select `:not(:disabled, [aria-disabled="true"])`. ([#714](https://github.com/vase-ui/vase-ui/pull/714))
- Calendar and Range Calendar: in `RangeCalendar.Root`, use the `Calendar` parts, such as `Calendar.Day` and `Calendar.DayButton`. The `RangeCalendar` parts other than `Root` are removed. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Calendar and Range Calendar: `isoWeek` is removed: give `:first-day-of-week="1"`. `timeZone` is removed: give `today`, such as `Temporal.Now.plainDateISO('Asia/Tokyo')`. The grid takes no calendar from the locale: give `calendar`. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Calendar and Range Calendar: with no `today`, the server HTML marks no day as today. With no value, `month`, `defaultMonth` or focused day, the page comes after the mount. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Calendar and Range Calendar: on a day button, use `[aria-current="date"]` for `data-today`. On a month or year cell, use it for `data-current`. Use `[aria-disabled="true"]` and `[aria-readonly="true"]` on `Calendar.Grid`. A day button keeps `data-selected`. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Calendar and Range Calendar: `data-multiple-months`, `data-broadcast-calendar`, `data-index`, `data-date` and `data-view` of the view trigger are removed. Bind the value of the slot or of the state. `state.weekend` and `data-weekend` are removed: give `modifiers`. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Calendar and Range Calendar: animate a page with a `<Transition>` around a `Calendar.Grid` that has the first day of its month as its key. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Calendar and Range Calendar: the navigation buttons get their names from `Intl.RelativeTimeFormat`, such as `next month`. `Calendar.WeekNumber` and `Calendar.ViewTrigger` have no `aria-label`. A write of `focusedDate` by the parent and `focus(date)` emit only the `update:*` events. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Checkbox, Checkbox Group, Radio Group and Switch: `details.event` of `checkedChange` and `valueChange` is the native `click` of the press, with `shiftKey` and the other modifier keys. A `change` that a script sends is the event of its details. ([#807](https://github.com/vase-ui/vase-ui/pull/807))
- Checkbox, Radio and Switch: `Checkbox.Root`, `Radio.Root` and `Switch.Root` are `Checkbox`, `Radio` and `Switch`. Each is one native `<input>`. Their types follow: `CheckboxRootProps` is `CheckboxProps`, and `Checkbox.Root.Props` is `Checkbox.Props`. `Checkbox.Indicator`, `Radio.Indicator` and `Switch.Thumb` are removed. Draw the mark with CSS on the input, on an element after the input (`:checked + .mark`), or in the `element` slot. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- Radio Group: `inputRef` is removed. A template ref on a `Radio` gives its input. An arrow key with Ctrl, Alt or Meta selects no radio. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- Context Menu, Menu and Menubar: `CheckboxItemIndicator` and `RadioItemIndicator` are removed. The default slot of `CheckboxItem` and `RadioItem` gets `state.checked`: show a mark with `v-if="state.checked"`, or select `[aria-checked="true"]`. ([#736](https://github.com/vase-ui/vase-ui/pull/736))
- Context Menu, Menu and Menubar: a submenu trigger and a context menu trigger keep `[data-popup-open]`. `Menubar` has no `data-modal` and no `data-has-submenu-open`: use `:has([aria-expanded="true"])`. The template ref of `Root` and `SubmenuRoot` has `close()`. ([#736](https://github.com/vase-ui/vase-ui/pull/736))
- Context Menu, Menu and Menubar: the default slot of `Menu.Viewport` gets `triggerId`: key a `<Transition>` with it. The change event of `CheckboxItem` and `RadioGroup` has the one reason `'item-press'`. ([#736](https://github.com/vase-ui/vase-ui/pull/736))
- Context Menu, Menu and Menubar: in a menu with a filter, an item that does not match gets `hidden` and stays mounted. A menu does not follow `KeepAlive`. A long press of a pen opens a context menu. ([#736](https://github.com/vase-ui/vase-ui/pull/736))
- Date Field, Time Field and Time Clock: a field `Root` renders one `<div role="group">`. Its last child is a hidden native input of the type `date`, `datetime-local` or `time`. A zoned value and a year and month use `text`. A field `Root` and `TimeClock.Face` have no `element` slot. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Field, Time Field and Time Clock: `ariaLabelledby` of the fields, and `ariaLabel`, `ariaLabelledby` and `ariaDescribedby` of `TimeClock.Face`, are plain attributes. An `aria-valuetext` on `Face` wins over `getAriaValueText`. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Field and Time Field: `Clear` has no content and no `aria-label`. Give it both in the language of the page. It is disabled while the field is empty, disabled or read-only. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Field and Time Field: the placeholder of a date unit is its narrow name from `Intl.DisplayNames`, such as `yr`, `mo` and `day`. A time unit and a day period show `--`. A `placeholder` on `Segment` wins. Backspace and Delete empty a segment. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Field and Time Field: the error messages are the messages of the browser. `Field.Error` with `match` gets `badInput` for a partial entry, and `rangeUnderflow`, `rangeOverflow` or `stepMismatch` for a value. A date that `unavailableDates` matches gives `customError`. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Field, Time Field and Time Clock: the state has no `invalid` and no `index`. Use `valid === false` and the `index` of the `segment` slot. `TimeClock.DayPeriod` and `TimeClock.ViewTrigger` have no `data-active`: select `[aria-pressed="true"]`. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Field and Time Field: a segment writes no `field-sizing`. Its `size` attribute gives its width. Add `field-sizing: content` in CSS for a width that follows the text. Only the first segment gets the `id` prop. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Field, Time Field and Time Clock: a native `<label>` of the first segment names the group at the mount. It names the group again after a change of `id`. Use `Field.Label` or a bound `aria-labelledby` for a name that changes. ([#719](https://github.com/vase-ui/vase-ui/pull/719))
- Date Picker, Date Range Picker and Time Picker: the parts `Portal`, `Arrow`, `Backdrop`, `Close`, `Title` and `Description` are removed. Use the Popover parts of these names, such as `Popover.Portal`. ([#740](https://github.com/vase-ui/vase-ui/pull/740))
- Date Picker, Date Range Picker and Time Picker: give a name to each trigger, to each range field and to `TimePicker.List`. The parts have no English name. The slots of a trigger have `text`, the value in the locale. ([#740](https://github.com/vase-ui/vase-ui/pull/740))
- Date Picker, Date Range Picker and Time Picker: an item is a `<button>`. Style an item with `[aria-selected="true"]` and `:disabled`, and a list or a column with `[aria-disabled="true"]` and `[aria-readonly="true"]`. The five field parts have no `element` slot. ([#740](https://github.com/vase-ui/vase-ui/pull/740))
- Date Range Picker: each form input keeps the name of `startName` or `endName`. The name of a `Field` around the picker is the key of its errors. The first Escape in the calendar puts back the range, and the next Escape closes the popup. ([#740](https://github.com/vase-ui/vase-ui/pull/740))
- Drawer: select the leave of a swipe with `.v-leave-to[data-swipe-direction]` and `[data-swipe-dismiss]`. On `SwipeArea`, use `:not([data-open])` in place of `data-closed`. Remove `allowPropagation()` and `isPropagationAllowed` from your `snapPointChange` listener. ([#735](https://github.com/vase-ui/vase-ui/pull/735))
- Drawer: bind no `padding-bottom` on a scroll body in `Drawer.VirtualKeyboardProvider`. The provider writes it while the keyboard is open. Give `--drawer-frontmost-height` a fallback, such as `var(--drawer-frontmost-height, var(--drawer-height))`. ([#735](https://github.com/vase-ui/vase-ui/pull/735))
- Field: `Field.Control` is removed: use `Input`. `Field.Validity` is removed: the default slot of `Field.Root` gives `validity`, `errors`, `value` and `initialValue`. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- Field: `validate(value, formValues)` of `Field.Root` gets the values of the form. `match` of `Field.Error` takes a key of `ValidityState` only. `invalid` on `Field.Root` shows an error with no `match`. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- Field: a label that is not a `<label>` names the control with `aria-labelledby`, and a click on it moves the focus to the control. A field shows no error while its control is disabled or read-only. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- Field: after a native reset, `initialValue` of the `Field.Root` slot is the value of the reset, and the field is not dirty. ([#763](https://github.com/vase-ui/vase-ui/pull/763))
- Field: a read-only control shows the `invalid` prop and an error of a `Form`, because the form submits its value. The browser and `validate` do not validate it. ([#807](https://github.com/vase-ui/vase-ui/pull/807))
- Fieldset: `Fieldset.Legend` renders a `<div>`. For a native `<legend>`, give it `as="legend"`. A disabled fieldset disables a part in the `<div>` legend. Select the legend of a disabled root with `.Fieldset:disabled .Legend`. ([#706](https://github.com/vase-ui/vase-ui/pull/706))
- Fieldset: a disabled `Fieldset.Root` whose element is not a `<fieldset>` also disables its parts. When the `element` slot of the root renders a `<div>`, give the `<div>` `role="group"`. ([#706](https://github.com/vase-ui/vase-ui/pull/706))
- Form: `validationMode` takes `'submit'`, `'blur'` and `'change'` in place of `'onSubmit'`, `'onBlur'` and `'onChange'`. Bind the `errors` of `Form` with `v-model:errors`. ([#694](https://github.com/vase-ui/vase-ui/pull/694))
- Form: `onFormSubmit` is removed. `submit(event, values)` gives the native `SubmitEvent` and the values of the form. While `Form` has a `submit` listener, it prevents the native submit: remove each `.prevent` and `event.preventDefault()` that only stops the submit. ([#705](https://github.com/vase-ui/vase-ui/pull/705))
- Meter and Progress: an `aria-label` or `aria-labelledby` of yours names the root, also with a label part and also with a blank value. With two labels, the root names the first label that it gets. The label has no `role="presentation"`. ([#696](https://github.com/vase-ui/vase-ui/pull/696), [#697](https://github.com/vase-ui/vase-ui/pull/697))
- Progress: while the progress is indeterminate, the root has no `aria-valuetext`, and `formattedValue` is `null`. `value` is optional: with no value, the progress is indeterminate. ([#697](https://github.com/vase-ui/vase-ui/pull/697))
- Navigation Menu: give `NavigationMenu.Content` the props of a `<Transition>` in `transition`. Put `NavigationMenu.Popup` and `NavigationMenu.Backdrop` in a `<Transition appear>`. `--popup-width` and `--popup-height` have no value at rest. ([#731](https://github.com/vase-ui/vase-ui/pull/731))
- Navigation Menu: `NavigationMenu.Link` has no `active`: give it `aria-current="page"`. For a router, put a native `<a>` in the `element` slot, in the slot of `<RouterLink custom>` or `<NuxtLink custom>`. ([#731](https://github.com/vase-ui/vase-ui/pull/731))
- Navigation Menu: a trigger names its content in `aria-controls`, not the popup. No element has `aria-owns`. `NavigationMenu.Popup` and `NavigationMenu.Viewport` have no `id` prop. `NavigationMenu.Root.Value` is `NavigationMenuRootValue`. ([#731](https://github.com/vase-ui/vase-ui/pull/731))
- Number Field: `NumberField.ScrubAreaCursor` and `teleportDistance` are removed, with the pointer lock. Style the cursor with CSS `cursor` on the scrub area, and on `html:has([data-scrubbing])` during a drag. `direction` of the scrub area is `orientation`. ([#718](https://github.com/vase-ui/vase-ui/pull/718))
- Number Field: give the `id` to `NumberField.Input`. `step` has no default: with none, a step is 1, and the hidden input has `step="any"`. Give the buttons a text or an `aria-label`. ([#718](https://github.com/vase-ui/vase-ui/pull/718))
- Number Field: PageUp and PageDown keep their native action. A step from an empty field gives 0 in the range. A `keydown` listener that calls `preventDefault()` stops the step of the key. ([#718](https://github.com/vase-ui/vase-ui/pull/718))
- OTP Field: replace `mask` with `type="password"` on each `OTPField.Input`. `OTPFieldInputProps` and `OTPField.Input.Props` are removed. The form input is the last child of the group, so give the last slot a class of its own. ([#712](https://github.com/vase-ui/vase-ui/pull/712))
- OTP Field: a native `<label for>` names the first slot only. Give the label an `id`, and give the root `aria-labelledby`, to name the group. ([#712](https://github.com/vase-ui/vase-ui/pull/712))
- Preview Card: a root keeps the payload of its trigger after the trigger leaves the DOM. It keeps it while a parent keeps the root open or a listener cancels its close. The reason `trigger-press` is removed. ([#730](https://github.com/vase-ui/vase-ui/pull/730))
- Resizable: `getLayout()`, `setLayout()` and `reset()` of the root are removed: write `v-model`. `getSize()` and the `resize` event of a panel are removed: read `state.size`, or `sizes` of the root slot. ([#703](https://github.com/vase-ui/vase-ui/pull/703))
- Resizable: an event gives the size of a fixed panel in pixels, such as `'240px'`, and each other size in percent. `ResizableRootLayout` and `ResizableRootLayoutSnapshot` are `ResizableLayout`, and `details.snapshot` of `layoutCommitted` is removed. `ResizableRootCommitEventReason` is `ResizableRootChangeEventReason`. ([#703](https://github.com/vase-ui/vase-ui/pull/703))
- Resizable: `dragEdges` is removed: put a `Resizable.Handle` with no size at the boundary. `hitAreaSize` is removed: set `--resizable-handle-hit-area-size`. With the `element` slot of a handle, end your element with `<span v-bind="targetProps" />`. ([#703](https://github.com/vase-ui/vase-ui/pull/703))
- Resizable: `ariaValuetext` and `getAriaValueText` of a handle are removed: set `aria-valuetext`. `Resizable.useParentPanel()`, `Resizable.useParentRoot()` and `Resizable.useLayoutStorage()` are removed with their types: give state to a child as props, and keep a stored layout in the `v-model` ref. ([#703](https://github.com/vase-ui/vase-ui/pull/703))
- Resizable: a size prop that is not valid has no effect and gives a warning in development. It does not throw. ([#703](https://github.com/vase-ui/vase-ui/pull/703))
- Scroll Area: `ScrollArea.Scrollbar` has no `hovering` state and no `data-hovering`. Select `.ScrollArea:hover .Scrollbar` in `@media (hover: hover)`. The thumb moves with CSS `translate`, not `transform`. ([#702](https://github.com/vase-ui/vase-ui/pull/702))
- Scroll Area: the root and the content have no `role="presentation"`. The four distance variables of the viewport are plain custom properties, so each element in the viewport inherits them. ([#702](https://github.com/vase-ui/vase-ui/pull/702))
- Select: `Select.Root` renders a `<div>` that holds the form inputs, so do not put it in a `<p>`. A template ref of the root has `element`, `inputElement` and `close()`. ([#732](https://github.com/vase-ui/vase-ui/pull/732))
- Select: `Select.ItemIndicator` is removed: render the mark from `state.selected` in the default slot of `Select.Item`, or select `[aria-selected="true"]`. A scroll arrow has no `data-visible` and no `data-direction`. ([#732](https://github.com/vase-ui/vase-ui/pull/732))
- Select: put a `<Transition>` around `Select.Popup`, with no `v-show` and no `appear`. The `id` of `Select.Label` is its `id` prop, else a generated id. ([#732](https://github.com/vase-ui/vase-ui/pull/732))
- Select: `SelectRootChangeEventReason` has the reasons of a value change, and `SelectRootOpenChangeEventReason` has the reasons of an open change. ([#732](https://github.com/vase-ui/vase-ui/pull/732))
- Separator: `Separator`, `Menu.Separator`, `ContextMenu.Separator`, `OTPField.Separator` and `Toolbar.Separator` write no `data-orientation`. ([#695](https://github.com/vase-ui/vase-ui/pull/695))
- Slider: `Slider.Thumb` renders its native range input in its `element` slot from `inputProps` and `inputRef`: `<input v-bind="inputProps" :ref="inputRef">`. A template ref on `Slider.Thumb` has `input`. ([#701](https://github.com/vase-ui/vase-ui/pull/701))
- Slider: `thumbAlignment` has no `'edge-client-only'`: use `'edge'`. It needs no script, so `CSPProvider` gives the slider no nonce. ([#701](https://github.com/vase-ui/vase-ui/pull/701))
- Slider: `getAriaLabel` of `Slider.Thumb` is removed: give each thumb an `aria-label`. `id` and `ariaLabelledby` of the root, and the `aria*` props and `tabindex` of a thumb, are attributes. ([#701](https://github.com/vase-ui/vase-ui/pull/701))
- Slider: `Slider.Label` renders a `<label>` for the input of the first thumb. No part has `data-index`. A key with Ctrl, Alt or Meta changes no value. ([#701](https://github.com/vase-ui/vase-ui/pull/701))
- Slider: `details.event` of `valueChange` is the browser event. Read the value from the first argument, and the name from the thumb input. ([#681](https://github.com/vase-ui/vase-ui/pull/681))
- Tabs: with no `defaultValue`, the first tab that is not disabled is active. To keep the tab with the value `0` active, give `Tabs.Root` `:default-value="0"`. ([#700](https://github.com/vase-ui/vase-ui/pull/700))
- Tabs: a tab activates at `click`, and with `activateOnFocus` at a key of the list. A focus from a script or from the Tab key activates nothing. `details.event` of a key is its `keydown`. ([#700](https://github.com/vase-ui/vase-ui/pull/700))
- Tabs: a disabled tab runs no `click` listener, and a disabled link tab does not navigate. The list stops each arrow key, Home and End that it handles. ([#700](https://github.com/vase-ui/vase-ui/pull/700))
- Tabs: a panel has no `data-hidden`: use `[hidden]`. A closed panel with `keepMounted` has `hidden` and `inert`. The panel that leaves has the direction of the new tab in `data-activation-direction`. `Tabs.Tab.Metadata` and `Tabs.Panel.Metadata` are removed. ([#700](https://github.com/vase-ui/vase-ui/pull/700))
- Toast: put the roots, or the positioners of anchored toasts, in a `<TransitionGroup>` with `:key="toast.id"`. `transitionStatus` is removed from the state, the toast object and the options of `add`. ([#728](https://github.com/vase-ui/vase-ui/pull/728))
- Toast: use `[inert]` in place of `data-limited`. Give the viewport an `aria-label`: it has no default name. ([#728](https://github.com/vase-ui/vase-ui/pull/728))
- Toast: use a template ref on `Toast.Root` (its `element`) in place of `ToastObject.ref`. `Toast.Root.ToastObject` is `ToastObject`. The second name `data-swipe-ignore` is removed: use `data-vase-ui-swipe-ignore`. ([#728](https://github.com/vase-ui/vase-ui/pull/728))
- Toggle Group: `ToggleGroup` has no `data-multiple`: bind a class with the value of `multiple`. The slots give `state.multiple`. ([#713](https://github.com/vase-ui/vase-ui/pull/713))
- Toggle Group and Toolbar: the server HTML has no `tabindex`. The tab stop comes at the mount: the item that had the focus last, else the first item that can take the focus. ([#721](https://github.com/vase-ui/vase-ui/pull/721))
- Toolbar: put a part of another family in the `element` slot of a toolbar part. Put a trigger or a `Toggle` in `Toolbar.Button`, and a `Switch`, `Checkbox`, `Radio` or `NumberField.Input` in `Toolbar.Input`. Set `disabled` on the toolbar part. ([#721](https://github.com/vase-ui/vase-ui/pull/721))
- Toolbar: `Toolbar.Input` renders `Input`: bind its text with `v-model`. With the `element` slot, it renders no `Input`: give `v-model` to the part in the slot. ([#721](https://github.com/vase-ui/vase-ui/pull/721))
- Toolbar: a disabled item that keeps the focus has `aria-disabled="true"` and no `disabled`. The toolbar stops a click, a press and each key on a disabled item. Tab, Escape, F1 to F12 and the keys with Ctrl, Alt or Meta pass. ([#721](https://github.com/vase-ui/vase-ui/pull/721))
- Toolbar: `Toolbar.Root.ItemMetadata` and `ToolbarRootItemMetadata` are removed. `Orientation` and `ToolbarRootOrientation` are `ToolbarOrientation`, also `Toolbar.Orientation`. ([#721](https://github.com/vase-ui/vase-ui/pull/721))
- Tooltip: a disabled fieldset and a `<button disabled>` do not stop a tooltip, so a tooltip can say why a control is disabled. The `disabled` state of the trigger says that the tooltip does not open from it. ([#729](https://github.com/vase-ui/vase-ui/pull/729))
- Tooltip: put `Toolbar.Button`, and the trigger of another popup, in the `element` slot of `Tooltip.Trigger`. A press on a trigger never keeps a hover open: with `closeOnClick` false, the tooltip closes when the pointer leaves. ([#729](https://github.com/vase-ui/vase-ui/pull/729))

### Added

- Add the Nuxt module `@vase-ui/vue/nuxt`, for Nuxt 4. It imports each namespace and composable, and it registers each part as a component, such as `<Dialog.Root>`. The option `prefix` puts a text before each name. The option `temporal` loads a `Temporal` polyfill where the engine has none. ([#766](https://github.com/vase-ui/vase-ui/pull/766))
- Add `LocaleProvider` (`@vase-ui/vue/locale-provider`). It gives its `locale` to each part below it, and the nearest provider wins. ([#707](https://github.com/vase-ui/vase-ui/pull/707))
- Add `useElement` (`@vase-ui/vue/use-element`). It gives the native element of a function ref, also of a component that exposes `element`. ([#738](https://github.com/vase-ui/vase-ui/pull/738))
- Add `disabled` to each portal part: it renders the content in place, also on the server. ([#687](https://github.com/vase-ui/vase-ui/pull/687))
- Add `defer` to each portal part: it moves the content after the other content of the same update mounts. ([#720](https://github.com/vase-ui/vase-ui/pull/720))
- Add `v-model:trigger-id` (`update:triggerId`) to the roots of Dialog, Alert Dialog, Drawer, Menu, Popover, Preview Card and Tooltip. ([#720](https://github.com/vase-ui/vase-ui/pull/720))
- Export the handle types `DialogHandle`, `AlertDialogHandle`, `DrawerHandle`, `MenuHandle`, `PopoverHandle`, `PreviewCardHandle` and `TooltipHandle`. ([#729](https://github.com/vase-ui/vase-ui/pull/729), [#733](https://github.com/vase-ui/vase-ui/pull/733))
- Calendar: add `modifiers`, which gives a day a state and a data attribute by a matcher. ([#724](https://github.com/vase-ui/vase-ui/pull/724))
- Resizable: the default slot of the root gives `sizes`, the size of each mounted panel in percent. ([#703](https://github.com/vase-ui/vase-ui/pull/703))
- Add an `Emits` type for each part with events, such as `Dialog.Root.Emits` and `DialogRootEmits`. A wrapper types its events with `interface Emits extends /* @vue-ignore */ DialogRootEmits {}` and `defineEmits<Emits>()`. ([#772](https://github.com/vase-ui/vase-ui/pull/772))
- Combobox: a read-only chip has `data-readonly`, and `readonly` in its state. ([#803](https://github.com/vase-ui/vase-ui/pull/803))
- In a development build, `open()` and `openWithPayload()` of a handle with no mounted root warn one time. `open(id)` of a Dialog, Alert Dialog or Drawer handle with an id that no trigger has warns one time. ([#813](https://github.com/vase-ui/vase-ui/pull/813))
- The site has a Benchmarks page. It compares Vase UI with Reka UI, Ark UI, Headless UI, Vuetify0 and Base UI: the size of each app, the features, and the render times, the hydration time and the memory in Chromium, Firefox and WebKit. A summary gives each behavior of Vase UI with its proof, and the time of each other Vue library over the time of Vase UI in each engine. Each cell where another Vue library adds fewer bytes, is faster or uses less memory links to a note that gives the behavior that costs the bytes, the time or the memory. Each summary cell where another Vue library is faster has a `*` that links to the section "Where Vase UI is larger or slower". Base UI stays in the tables as the React reference. ([#776](https://github.com/vase-ui/vase-ui/pull/776), [#780](https://github.com/vase-ui/vase-ui/pull/780), [#781](https://github.com/vase-ui/vase-ui/pull/781), [#782](https://github.com/vase-ui/vase-ui/pull/782), [#783](https://github.com/vase-ui/vase-ui/pull/783), [#784](https://github.com/vase-ui/vase-ui/pull/784), [#785](https://github.com/vase-ui/vase-ui/pull/785), [#786](https://github.com/vase-ui/vase-ui/pull/786), [#793](https://github.com/vase-ui/vase-ui/pull/793), [#794](https://github.com/vase-ui/vase-ui/pull/794), [#797](https://github.com/vase-ui/vase-ui/pull/797), [#821](https://github.com/vase-ui/vase-ui/pull/821), [#829](https://github.com/vase-ui/vase-ui/pull/829), [#828](https://github.com/vase-ui/vase-ui/pull/828), [#832](https://github.com/vase-ui/vase-ui/pull/832))

### Changed

- A popup closes at a tap outside it, at the `pointerup`. A tap ends in less than 1 s, moves 8 px or less and gets no `pointercancel`. So a touch that scrolls the page keeps the popup open. A tap that closes a layer, such as a tap on a backdrop, sends no `click` to the page under it. ([#778](https://github.com/vase-ui/vase-ui/pull/778), [#788](https://github.com/vase-ui/vase-ui/pull/788))
- An `Arrow` is in the padding box of the popup when the popup has a `position`, else of the positioner. `arrowPadding` keeps the same space from each inner edge. An arrow that would go into the border of the popup gets `data-uncentered`. ([#779](https://github.com/vase-ui/vase-ui/pull/779))
- `--transform-origin` is in the pixels of the popup, from its border box. The arrow and the origin follow a CSS `zoom` of the popup and of each element between the positioner and the arrow. ([#792](https://github.com/vase-ui/vase-ui/pull/792))
- Select: a positioner over the trigger has `display: flex`, and its popup has `flex: 1` and `min-height: 0`. A `Select.List` in that popup takes the room that the other children leave. The margins of two children next to each other do not collapse. ([#792](https://github.com/vase-ui/vase-ui/pull/792), [#801](https://github.com/vase-ui/vase-ui/pull/801))
- The portal of Popover, Menu, Context Menu, Select, Combobox and Autocomplete renders a visually hidden `<span>` in place while the popup is open and Tab can leave it. Its `aria-owns` names the popup, so a screen reader reads the popup after its trigger. `Combobox.Popup` and `Autocomplete.Popup` have a generated `id` in each form. ([#813](https://github.com/vase-ui/vase-ui/pull/813), [#824](https://github.com/vase-ui/vase-ui/pull/824))
- Combobox with no `items`: the root keeps the popup in the DOM from the first autofill of the browser, with `hidden` and `inert`. ([#803](https://github.com/vase-ui/vase-ui/pull/803))
- A production build throws each error in a short form, such as `Vase UI error #3 ["Image"]: https://vase-ui.com/errors#3`. The Errors page gives the text of each code. A development build throws the full text. ([#825](https://github.com/vase-ui/vase-ui/pull/825))
- A popup opens with less work, and a long list orders and highlights its items with less work. ([#805](https://github.com/vase-ui/vase-ui/pull/805), [#806](https://github.com/vase-ui/vase-ui/pull/806))
- Combobox makes no filter at the mount. Tooltip, Preview Card, Navigation Menu, Select and Combobox do not load the code that makes the page inert. In the benchmark apps (Chromium, CPU at 4×, median of 20 rounds), the mount of Combobox, Tooltip, Menu, Dialog and Popover takes 6% to 8% less time. The key open of a combobox with 1,000 options takes 11% less time, and a highlight step 17% less. The Tooltip app is 3,782 B smaller (gzip 1,187 B), the Combobox app 1,108 B and the Select app 1,003 B. The Menu app is 227 B larger, and the Dialog and Popover apps 38 B. ([#831](https://github.com/vase-ui/vase-ui/pull/831))

### Fixed

- Toast: after F6, an Escape in `Toast.Viewport` returns the focus to where it was. A popup under the toasts stays open. ([#625](https://github.com/vase-ui/vase-ui/pull/625))
- An element that a native `<slot>` projects into a popup counts as inside the popup for a dismiss, the focus and the hover. ([#655](https://github.com/vase-ui/vase-ui/pull/655))
- The style elements of Scroll Area and Select follow their part into another document or shadow root, so the native scrollbar stays hidden there. ([#639](https://github.com/vase-ui/vase-ui/pull/639))
- A part that mounts on a condition has one root node. A `<Transition>`, `v-show` and a custom directive on the part apply to its element. ([#612](https://github.com/vase-ui/vase-ui/pull/612))
- Combobox: the form input has the same id in the server HTML and in the first render. ([#774](https://github.com/vase-ui/vase-ui/pull/774))
- Slider: `preventDefault()` in a `keydown` listener of a thumb keeps the value, as on a native range input. When the parent adds or removes a value during a press, the end of the press commits only a later change. ([#790](https://github.com/vase-ui/vase-ui/pull/790))
- Number Field: a step button that becomes disabled or read-only during a press does not step again at the click of that press. ([#790](https://github.com/vase-ui/vase-ui/pull/790))
- Toast: a swipe that moves back 10 px or more in its direction keeps the toast. ([#791](https://github.com/vase-ui/vase-ui/pull/791))
- Toast: with the `element` slot, `Toast.Title` and `Toast.Description` name the toast only while their element has content. ([#815](https://github.com/vase-ui/vase-ui/pull/815))
- Menu, Context Menu and Menubar: a typed string ends at the close, so a Space after a fast open presses the item. An arrow key on the trigger of an open menu goes to the first or the last item. A new `id` of a trigger, `Menu.List` or `Menu.Popup` keeps the ARIA names. The press of a screen reader on a trigger opens the menu with the focus on its first item. `Menu.Input` and `Menu.Clear` are disabled in a disabled root. ([#795](https://github.com/vase-ui/vase-ui/pull/795))
- Menu with a filter: `defaultOpen` and `open` give the focus to the input. Shift with an arrow key, Home or End selects text in the input. The focus follows the pointer between the input of a submenu and the input of its parent. A drag release on an item keeps the focus in the input. A touch or a pen move gives the input no focus, so the screen keyboard stays closed. ([#804](https://github.com/vase-ui/vase-ui/pull/804))
- Menu: a press on a sibling submenu trigger closes the open submenu with `sibling-open`. A focus that goes into a submenu in a portal to a shadow root keeps the menu open. A root context menu with `collisionAvoidance` side `flip` stays in the layout viewport. ([#804](https://github.com/vase-ui/vase-ui/pull/804))
- Menu: a pointer that rests in the triangle of a submenu highlights the item under it. ([#810](https://github.com/vase-ui/vase-ui/pull/810))
- Menubar: a mouse press that opens a menu keeps the focus in the popup. With one root for more than one trigger, a hover and the focus move the open menu to another trigger. A disabled bar disables a trigger with a handle. ([#818](https://github.com/vase-ui/vase-ui/pull/818))
- Navigation Menu: a kept popup that leaves with CSS on `[hidden]` keeps its panel and its place until its animations end. A hover on another trigger during the leave opens it at once. ([#804](https://github.com/vase-ui/vase-ui/pull/804))
- Form and Field: the values of a `Form` hold only the inputs whose `form` is that form, as `FormData` does. A required checkbox of another form does not block the submit. `dirty` on `Field.Root` counts for the required rule. ([#796](https://github.com/vase-ui/vase-ui/pull/796))
- Input: an edit keeps the bad input of a number input, such as `e`, and a space at the end of an email input. ([#796](https://github.com/vase-ui/vase-ui/pull/796))
- Field: a control with an `id` prop gives that id to a `Field.Label` after it in the server HTML. In `blur` mode, and in `submit` mode before the first submit, a change of the parent takes back an error, as an edit does. ([#807](https://github.com/vase-ui/vase-ui/pull/807))
- Select: `Select.ItemText` outside `Select.Item` throws an error that names the part. A kept popup gets the focus at its second open. The typed string ends when the focus leaves the select, and at each close. ([#798](https://github.com/vase-ui/vase-ui/pull/798), [#820](https://github.com/vase-ui/vase-ui/pull/820))
- Select: the text of the selected item stays over the value under a CSS `zoom` of the page. A release on a pseudo-element of the trigger of a modal select keeps the popup open. ([#809](https://github.com/vase-ui/vase-ui/pull/809), [#820](https://github.com/vase-ui/vase-ui/pull/820))
- Autocomplete: a `null` model is a controlled empty text. With `mode="both"`, a read-only root keeps its text. ([#798](https://github.com/vase-ui/vase-ui/pull/798))
- Combobox and Autocomplete: with `autoHighlight`, an emptied text gives the highlight to the selected item, and the first item that mounts after a typed text gets the highlight. A close emits `itemHighlighted` with no item. ([#798](https://github.com/vase-ui/vase-ui/pull/798), [#803](https://github.com/vase-ui/vase-ui/pull/803))
- Combobox: a press on a chip or on the input group gives the focus to the input and opens the popup. A chip of a disabled or read-only root takes no key. A disabled item calls no click listener. The element of `finalFocus` gets the focus at a close. In a field, `Field.Label` and `Combobox.Label` both name a trigger that is the control. ([#803](https://github.com/vase-ui/vase-ui/pull/803))
- Combobox: a value that the parent keeps after the user empties the input shows its label again at new `items`. A focus that leaves the input of a closed popup puts the text back. The press of a screen reader on the trigger opens the popup. ([#803](https://github.com/vase-ui/vase-ui/pull/803))
- Combobox: in a virtualized grid, ArrowDown and ArrowUp go to the same column of the next row. Typed text removes the highlight of a virtualized list. ([#822](https://github.com/vase-ui/vase-ui/pull/822))
- Dialog, Alert Dialog and Drawer: the scroll lock waits while another library locks the page, and takes over when that lock goes. The restore keeps an `overflow-y` of the page. ([#799](https://github.com/vase-ui/vase-ui/pull/799))
- Dialog, Alert Dialog and Drawer: a press or a key click in a closed shadow root in the popup does not close it. When the focused element of the popup leaves the DOM, the popup takes the focus. When a root of a handle unmounts, an older root holds the handle again. ([#799](https://github.com/vase-ui/vase-ui/pull/799))
- Drawer: a mouse swipe clears a selection in the popup. A swipe ends when its area becomes disabled. `Drawer.Backdrop` writes `--drawer-height` only while the frontmost drawer has a height. ([#799](https://github.com/vase-ui/vase-ui/pull/799), [#811](https://github.com/vase-ui/vase-ui/pull/811))
- A modal popup gives the focus to an `initialFocus` element outside it only after the page becomes inert, so an inert element gets no focus. ([#811](https://github.com/vase-ui/vase-ui/pull/811))
- The scroll lock keeps static, absolute, fixed and sticky elements in place, and keeps the scrollbars of the view. The unlock does not animate a smooth scroll back. ([#817](https://github.com/vase-ui/vase-ui/pull/817))
- Popover, Tooltip and Preview Card: a press on an element with `aria-haspopup` in a popup that a hover opened keeps the popup open. The focus that leaves the trigger of a popover that a hover opened closes nothing. After an open by code, the close gives the focus first to the element that had it before the open. ([#800](https://github.com/vase-ui/vase-ui/pull/800))
- Tooltip: a kept tooltip with `trackCursorAxis` follows the pointer while it is closed, so an open by code comes at the last point. ([#800](https://github.com/vase-ui/vase-ui/pull/800))
- Calendar: a hold of `Calendar.PreviousButton` or `Calendar.NextButton` ends when the button or the calendar becomes disabled. ([#808](https://github.com/vase-ui/vase-ui/pull/808))
- The typeahead lowers the case with no locale, so `i` matches `Istanbul` in a Turkish runtime. The arrow keys and the typeahead skip an item with `visibility: hidden`. A key that opens a menu, a select or a combobox highlights the first or the last item that is not disabled. ([#820](https://github.com/vase-ui/vase-ui/pull/820))
- In Firefox, a mouse move with no button after a release outside the view ends the swipe of a toast. It also ends the opening press of a popup, and the popup closes with `cancel-open`. ([#820](https://github.com/vase-ui/vase-ui/pull/820), [#822](https://github.com/vase-ui/vase-ui/pull/822))
- A press on a trigger whose parent holds the popup open starts the drag, so a release on an item selects it. A press that closes a held select keeps the focus on the trigger. ([#824](https://github.com/vase-ui/vase-ui/pull/824))
- A press that closes a popup keeps the focus on its trigger, and `finalFocus` applies after it in each browser. ([#826](https://github.com/vase-ui/vase-ui/pull/826))
- Menu: a press on the trigger of a menu that a hover opened keeps the menu open and the focus in the popup. A press on the backdrop, the fixed element or the viewport of a popup that the press closes keeps the focus where the close puts it, and does not give it to `<body>`. A press on an element of the page outside the popup still gives that element the focus. ([#827](https://github.com/vase-ui/vase-ui/pull/827))
- Toast: no element with `aria-hidden` has a tab stop. While a toast of high priority has `aria-hidden`, the toast, its `Toast.Action` and its `Toast.Close` have `tabindex="-1"`. `Toast.Viewport` then has `tabindex="0"`, and Tab to the viewport moves the focus to the first toast. `Toast.Close` of a collapsed stack has `tabindex="-1"`. ([#833](https://github.com/vase-ui/vase-ui/pull/833))

### Size

The sums of the sizes of the public entries, each built with Vue as an external module:

| Measure | 2026.11.1 (B) | 2026.11.2 (B) |
| ------- | ------------: | ------------: |
| Raw     |     3,930,712 |     2,215,691 |
| gzip    |     1,286,563 |       729,559 |
| Brotli  |     1,116,053 |       636,542 |

## 2026.11.1

Same Base UI release and commit as 2026.11.0.

### Added

- Add `useForwardProps` and `useForwardPropsEmits` for wrappers. Warn in development about cast Boolean props that replace defaults or parent values. ([#601](https://github.com/vase-ui/vase-ui/pull/601))

### Changed

- Direct bug reports and ideas to GitHub Discussions. ([#598](https://github.com/vase-ui/vase-ui/pull/598))
- Show how to keep omitted Boolean props as `undefined` in wrappers. ([#600](https://github.com/vase-ui/vase-ui/pull/600))

### Fixed

- Pair Date Picker with Time Picker in the date and time demo. Keep AM and PM text whole in the demos. ([#597](https://github.com/vase-ui/vase-ui/pull/597))
- Keep the full focus ring of a day within a selected range in the range demos. ([#599](https://github.com/vase-ui/vase-ui/pull/599))

## 2026.11.0

Matches Base UI 1.9.0. Includes later Base UI changes through `315eba7a` (2026-11-13).

### Added

- State how to support the library. ([#2](https://github.com/vase-ui/vase-ui/pull/2))
- Add mergeProps. ([#3](https://github.com/vase-ui/vase-ui/pull/3))
- Add Separator. ([#9](https://github.com/vase-ui/vase-ui/pull/9))
- Add Button. ([#13](https://github.com/vase-ui/vase-ui/pull/13))
- Add DirectionProvider. ([#15](https://github.com/vase-ui/vase-ui/pull/15))
- Add CSPProvider. ([#16](https://github.com/vase-ui/vase-ui/pull/16))
- Add useRender. ([#18](https://github.com/vase-ui/vase-ui/pull/18))
- Add the documentation site and the parity page. ([#19](https://github.com/vase-ui/vase-ui/pull/19))
- Add the thanks page. ([#21](https://github.com/vase-ui/vase-ui/pull/21))
- Add the pages and demos of Button and Separator. ([#22](https://github.com/vase-ui/vase-ui/pull/22))
- Add Progress. ([#35](https://github.com/vase-ui/vase-ui/pull/35))
- Add the Progress page and demos. ([#37](https://github.com/vase-ui/vase-ui/pull/37))
- Add Meter. ([#39](https://github.com/vase-ui/vase-ui/pull/39))
- Add useMediaQuery. ([#40](https://github.com/vase-ui/vase-ui/pull/40))
- Add Fieldset. ([#42](https://github.com/vase-ui/vase-ui/pull/42))
- Add Avatar. ([#43](https://github.com/vase-ui/vase-ui/pull/43))
- Add Collapsible. ([#44](https://github.com/vase-ui/vase-ui/pull/44))
- Add the root of Scroll Area. ([#47](https://github.com/vase-ui/vase-ui/pull/47))
- Add the Avatar page and demos. ([#48](https://github.com/vase-ui/vase-ui/pull/48))
- Add the pages of mergeProps, useRender, DirectionProvider and CSPProvider. ([#51](https://github.com/vase-ui/vase-ui/pull/51))
- Add the Collapsible page and demos. ([#52](https://github.com/vase-ui/vase-ui/pull/52))
- Add the viewport of Scroll Area. ([#56](https://github.com/vase-ui/vase-ui/pull/56))
- Add the scrollbar of Scroll Area. ([#66](https://github.com/vase-ui/vase-ui/pull/66))
- Add the thumb of Scroll Area. ([#70](https://github.com/vase-ui/vase-ui/pull/70))
- Add the root and the button of Toolbar. ([#71](https://github.com/vase-ui/vase-ui/pull/71))
- Add the corner and the content of Scroll Area. ([#75](https://github.com/vase-ui/vase-ui/pull/75))
- Add the group, the link, the input and the separator of Toolbar. ([#76](https://github.com/vase-ui/vase-ui/pull/76))
- Add Toggle Group and Toggle. ([#78](https://github.com/vase-ui/vase-ui/pull/78))
- Add the root, the item, the header and the trigger of Accordion. ([#80](https://github.com/vase-ui/vase-ui/pull/80))
- Add the root, the list and the tab of Tabs. ([#82](https://github.com/vase-ui/vase-ui/pull/82))
- Add the Scroll Area page, and keep a scroll snap that a consumer writes. ([#87](https://github.com/vase-ui/vase-ui/pull/87))
- Add the Toolbar page and demos. ([#89](https://github.com/vase-ui/vase-ui/pull/89))
- Add the Toggle and Toggle Group pages. ([#90](https://github.com/vase-ui/vase-ui/pull/90))
- Add Form. ([#95](https://github.com/vase-ui/vase-ui/pull/95))
- Add the panel of Tabs. ([#98](https://github.com/vase-ui/vase-ui/pull/98))
- Add Field. ([#99](https://github.com/vase-ui/vase-ui/pull/99))
- Add the panel of Accordion. ([#100](https://github.com/vase-ui/vase-ui/pull/100))
- Add Switch. ([#103](https://github.com/vase-ui/vase-ui/pull/103))
- Write exact labelling attributes in server HTML. ([#104](https://github.com/vase-ui/vase-ui/pull/104))
- Add the indicator of Tabs. ([#105](https://github.com/vase-ui/vase-ui/pull/105))
- Add the Accordion page. ([#109](https://github.com/vase-ui/vase-ui/pull/109))
- Add the page, the demos and the Nuxt page of Tabs. ([#110](https://github.com/vase-ui/vase-ui/pull/110))
- Add Input. ([#111](https://github.com/vase-ui/vase-ui/pull/111))
- Add the error and the validity of Field. ([#112](https://github.com/vase-ui/vase-ui/pull/112))
- Add the Switch page and demo. ([#115](https://github.com/vase-ui/vase-ui/pull/115))
- Add the label, the description and the item of Field. ([#119](https://github.com/vase-ui/vase-ui/pull/119))
- Add the Field page and demo. ([#125](https://github.com/vase-ui/vase-ui/pull/125))
- Add the root and the control of Slider. ([#128](https://github.com/vase-ui/vase-ui/pull/128))
- Add Radio. ([#129](https://github.com/vase-ui/vase-ui/pull/129))
- Add the root of Checkbox. ([#131](https://github.com/vase-ui/vase-ui/pull/131))
- Add the root and the group of Number Field. ([#132](https://github.com/vase-ui/vase-ui/pull/132))
- Add the indicator of Checkbox. ([#134](https://github.com/vase-ui/vase-ui/pull/134))
- Add the thumb of Slider. ([#137](https://github.com/vase-ui/vase-ui/pull/137))
- Add the indicator of Radio. ([#141](https://github.com/vase-ui/vase-ui/pull/141))
- Add the Checkbox page and demo. ([#142](https://github.com/vase-ui/vase-ui/pull/142))
- Add the track and the indicator of Slider. ([#145](https://github.com/vase-ui/vase-ui/pull/145))
- Add the input of Number Field. ([#146](https://github.com/vase-ui/vase-ui/pull/146))
- Add the root of Dialog. ([#150](https://github.com/vase-ui/vase-ui/pull/150))
- Add the root of OTP Field. ([#151](https://github.com/vase-ui/vase-ui/pull/151))
- Add the root and the trigger of Tooltip. ([#152](https://github.com/vase-ui/vase-ui/pull/152))
- Add Checkbox Group. ([#153](https://github.com/vase-ui/vase-ui/pull/153))
- Add the root and the trigger of Popover. ([#154](https://github.com/vase-ui/vase-ui/pull/154))
- Add Radio Group. ([#155](https://github.com/vase-ui/vase-ui/pull/155))
- Add the root, the list, the item, the link and the icon of Navigation Menu. ([#156](https://github.com/vase-ui/vase-ui/pull/156))
- Add the input of OTP Field. ([#164](https://github.com/vase-ui/vase-ui/pull/164))
- Add the Radio Group page and demo. ([#165](https://github.com/vase-ui/vase-ui/pull/165))
- Add the store and the root of Menu. ([#166](https://github.com/vase-ui/vase-ui/pull/166))
- Radio Group: follow a native reset. ([#167](https://github.com/vase-ui/vase-ui/pull/167))
- Add the root and the trigger of Preview Card. ([#168](https://github.com/vase-ui/vase-ui/pull/168))
- Checkbox Group: add the parent checkbox. ([#171](https://github.com/vase-ui/vase-ui/pull/171))
- Add the filter and the item functions of Combobox. ([#173](https://github.com/vase-ui/vase-ui/pull/173))
- Add the backdrop, the title, the description, the close button and the viewport of Dialog. ([#175](https://github.com/vase-ui/vase-ui/pull/175))
- Add the root of Alert Dialog. ([#176](https://github.com/vase-ui/vase-ui/pull/176))
- Add the root of Drawer. ([#178](https://github.com/vase-ui/vase-ui/pull/178))
- Add Menubar. ([#180](https://github.com/vase-ui/vase-ui/pull/180))
- Add the OTP Field page and demos, with the cases of the Vue port. ([#182](https://github.com/vase-ui/vase-ui/pull/182))
- Add the trigger, the content and the viewport of Navigation Menu. ([#183](https://github.com/vase-ui/vase-ui/pull/183))
- Add the root and the trigger of Context Menu. ([#185](https://github.com/vase-ui/vase-ui/pull/185))
- Add the portal, the positioner, the popup and the arrow of Tooltip. ([#187](https://github.com/vase-ui/vase-ui/pull/187))
- Add the label of Slider, with the pointer and touch cases. ([#188](https://github.com/vase-ui/vase-ui/pull/188))
- Add the page, the demos and the Nuxt page of Checkbox Group. ([#189](https://github.com/vase-ui/vase-ui/pull/189))
- Add the buttons of Number Field, with the rest of the cases of the root. ([#190](https://github.com/vase-ui/vase-ui/pull/190))
- Add the provider, the viewport, the portal, the root and the content of Toast. ([#191](https://github.com/vase-ui/vase-ui/pull/191))
- Add the portal and the trigger of Dialog. ([#193](https://github.com/vase-ui/vase-ui/pull/193))
- Add the provider, the indent parts, the backdrop, the content and the parts that Drawer takes from Dialog. ([#195](https://github.com/vase-ui/vase-ui/pull/195))
- Add the popup parts, the size transition of the popup and the dismissal of Navigation Menu. ([#196](https://github.com/vase-ui/vase-ui/pull/196))
- Add the root, the trigger, the value, the icon and the label of Select. ([#199](https://github.com/vase-ui/vase-ui/pull/199))
- Add the popup of Dialog. ([#200](https://github.com/vase-ui/vase-ui/pull/200))
- Add the scrub area of Number Field, with its docs page. ([#201](https://github.com/vase-ui/vase-ui/pull/201))
- Open Tooltip on focus, with the hover cases and the detached trigger cases. ([#202](https://github.com/vase-ui/vase-ui/pull/202))
- Add the popup parts of Preview Card, and position it against the hovered line of its link. ([#206](https://github.com/vase-ui/vase-ui/pull/206))
- Add the title, the description, the close button and the action button of Toast. ([#207](https://github.com/vase-ui/vase-ui/pull/207))
- Add the trigger and the popup of Menu. ([#209](https://github.com/vase-ui/vase-ui/pull/209))
- Add the portal, the positioner, the popup, the list and the item parts of Select. ([#210](https://github.com/vase-ui/vase-ui/pull/210))
- Keep Navigation Menu open while the pointer is on its popup, with the first Base UI cases of the root. ([#211](https://github.com/vase-ui/vase-ui/pull/211))
- Add the value state and the form wiring of the root of Combobox. ([#212](https://github.com/vase-ui/vase-ui/pull/212))
- Add the hover cases of Preview Card, and keep it open while the pointer is on its popup. ([#213](https://github.com/vase-ui/vase-ui/pull/213))
- Add the swipe area and the snap points of Drawer. ([#214](https://github.com/vase-ui/vase-ui/pull/214))
- Add the provider of Tooltip. ([#217](https://github.com/vase-ui/vase-ui/pull/217))
- Add the positioner and the popup parts of Context Menu. ([#218](https://github.com/vase-ui/vase-ui/pull/218))
- Add the hoverable popup, the cursor tracking and the nested trigger rule of Tooltip. ([#219](https://github.com/vase-ui/vase-ui/pull/219))
- Open Preview Card on focus, with the detached trigger cases. ([#220](https://github.com/vase-ui/vase-ui/pull/220))
- Add the highlight of the root, the input, the input group, the clear button and the icon of Combobox. ([#221](https://github.com/vase-ui/vase-ui/pull/221))
- Add the entry point of Navigation Menu, with the Base UI cases of the nested menus and of the size, and the Navigation Menu page. ([#222](https://github.com/vase-ui/vase-ui/pull/222))
- Add the positioner, the arrow and the entry point of Toast, with the Toast page. ([#223](https://github.com/vase-ui/vase-ui/pull/223))
- Add the items, the checkbox and radio items, the groups and the list of Menu. ([#224](https://github.com/vase-ui/vase-ui/pull/224))
- Add the trigger, the portal, the popup and the viewport of Drawer. ([#225](https://github.com/vase-ui/vase-ui/pull/225))
- Add the viewport and the entry point of Preview Card, with the Preview Card page. ([#226](https://github.com/vase-ui/vase-ui/pull/226))
- Give a trigger its focus guards with one root node. ([#227](https://github.com/vase-ui/vase-ui/pull/227))
- Add the value of Slider, with the Slider page. ([#228](https://github.com/vase-ui/vase-ui/pull/228))
- Add the trigger of Alert Dialog. ([#230](https://github.com/vase-ui/vase-ui/pull/230))
- Add the virtual keyboard provider of Drawer, with its Base UI cases. ([#231](https://github.com/vase-ui/vase-ui/pull/231))
- Add the root, the value and the filter of Autocomplete. ([#232](https://github.com/vase-ui/vase-ui/pull/232))
- Add the viewport and the entry point of Tooltip, with the Tooltip page. ([#234](https://github.com/vase-ui/vase-ui/pull/234))
- Add the portal, the positioner, the popup, the arrow and the backdrop of Combobox. ([#235](https://github.com/vase-ui/vase-ui/pull/235))
- Add the portal, the positioner, the popup, the arrow and the label parts of Popover. ([#237](https://github.com/vase-ui/vase-ui/pull/237))
- Move the focus into Menu and back. ([#238](https://github.com/vase-ui/vase-ui/pull/238))
- Move the highlight with the keys, place the selected item over the trigger, and move the focus into Select and back. ([#239](https://github.com/vase-ui/vase-ui/pull/239))
- Add the modal state of Menu. ([#240](https://github.com/vase-ui/vase-ui/pull/240))
- Open Menu on hover, and add the submenu root and the submenu trigger of Menu. ([#242](https://github.com/vase-ui/vase-ui/pull/242))
- Add the list, the items and the groups of Combobox. ([#245](https://github.com/vase-ui/vase-ui/pull/245))
- Move the highlight of Menu with the keys. ([#248](https://github.com/vase-ui/vase-ui/pull/248))
- Add the entry point and the docs page of Alert Dialog. ([#249](https://github.com/vase-ui/vase-ui/pull/249))
- Move the focus into Popover and back, open it on hover, and add its modal state. ([#250](https://github.com/vase-ui/vase-ui/pull/250))
- Add the items, the submenu parts and the docs page of Context Menu. ([#251](https://github.com/vase-ui/vase-ui/pull/251))
- Add the Portals section to the quick start. ([#253](https://github.com/vase-ui/vase-ui/pull/253))
- Add the entry point and the docs page of Dialog. ([#254](https://github.com/vase-ui/vase-ui/pull/254))
- Add the entry point and the docs page of Drawer. ([#256](https://github.com/vase-ui/vase-ui/pull/256))
- Add the modal state of Select, with the first Base UI cases of the root. ([#257](https://github.com/vase-ui/vase-ui/pull/257))
- Add the trigger, the label and the value of Combobox. ([#259](https://github.com/vase-ui/vase-ui/pull/259))
- Open Menu with a press. ([#261](https://github.com/vase-ui/vase-ui/pull/261))
- Add the chips of Combobox, with the Base UI cases of the input. ([#264](https://github.com/vase-ui/vase-ui/pull/264))
- Add the parts that Autocomplete takes from Combobox, with the Base UI cases. ([#265](https://github.com/vase-ui/vase-ui/pull/265))
- Add the scroll arrows, the entry point and the docs page of Select. ([#266](https://github.com/vase-ui/vase-ui/pull/266))
- Add the filter provider, the input, the clear button and the empty message of Menu. ([#268](https://github.com/vase-ui/vase-ui/pull/268))
- Add the Animation page of the handbook, with motion-v. ([#272](https://github.com/vase-ui/vase-ui/pull/272))
- Add the Styling, Composition, Customization, Forms and TypeScript pages of the handbook. ([#274](https://github.com/vase-ui/vase-ui/pull/274))
- Add the empty and status parts, the entry point and the docs page of Autocomplete. ([#276](https://github.com/vase-ui/vase-ui/pull/276))
- Filter a submenu of Menu. ([#279](https://github.com/vase-ui/vase-ui/pull/279))
- Add the viewport of Popover, with the first Base UI cases of the root. ([#281](https://github.com/vase-ui/vase-ui/pull/281))
- Add the viewport of Menu, with the first Base UI cases of the root. ([#286](https://github.com/vase-ui/vase-ui/pull/286))
- Add the entry point of Combobox, with the last Base UI cases of the root. ([#287](https://github.com/vase-ui/vase-ui/pull/287))
- Add the Base UI cases of the root and of the detached triggers of Popover, and the Popover page. ([#289](https://github.com/vase-ui/vase-ui/pull/289))
- Add the Combobox page, the demos and the Nuxt page. ([#290](https://github.com/vase-ui/vase-ui/pull/290))
- Accept the aria-description attribute on every part. ([#295](https://github.com/vase-ui/vase-ui/pull/295))
- Add the entry point of Menu, the Menu page and its demos. ([#298](https://github.com/vase-ui/vase-ui/pull/298))
- Add the Fieldset, Form and Menubar pages. ([#301](https://github.com/vase-ui/vase-ui/pull/301))
- Add the form library sections and the Select, Combobox and Autocomplete fields to the Forms page. ([#303](https://github.com/vase-ui/vase-ui/pull/303))
- Record the components that Base UI does not have. The parity page lists them. ([#305](https://github.com/vase-ui/vase-ui/pull/305))
- Add the Temporal helpers and keep the date entry points out of the barrel. ([#312](https://github.com/vase-ui/vase-ui/pull/312))
- Add the security policy. ([#314](https://github.com/vase-ui/vase-ui/pull/314))
- Add the root, the panel and the handle of Resizable. ([#335](https://github.com/vase-ui/vase-ui/pull/335))
- Add the root, the grid and the day parts of Calendar. ([#346](https://github.com/vase-ui/vase-ui/pull/346))
- Add Time Clock. ([#350](https://github.com/vase-ui/vase-ui/pull/350))
- Add collapsible panels and the actions of Resizable. ([#363](https://github.com/vase-ui/vase-ui/pull/363))
- Add Date Field. ([#384](https://github.com/vase-ui/vase-ui/pull/384))
- Add Time Field. ([#386](https://github.com/vase-ui/vase-ui/pull/386))
- Add the navigation, the captions and the week numbers of Calendar. ([#389](https://github.com/vase-ui/vase-ui/pull/389))
- Add sizes with units, fixed panels and snap points to Resizable. ([#390](https://github.com/vase-ui/vase-ui/pull/390))
- Add the Tailwind variant of a demo, with the Button demos. ([#411](https://github.com/vase-ui/vase-ui/pull/411))
- Add the Tailwind demos of Dialog, Alert Dialog and Drawer. ([#417](https://github.com/vase-ui/vase-ui/pull/417))
- Add the Tailwind demos of Menu, Menubar, Context Menu and Navigation Menu. ([#418](https://github.com/vase-ui/vase-ui/pull/418))
- Add the Tailwind demos of the disclosure, display, toggle and form control pages. ([#420](https://github.com/vase-ui/vase-ui/pull/420))
- Add the Tailwind demos of Autocomplete and Combobox. ([#421](https://github.com/vase-ui/vase-ui/pull/421))
- Add the Tailwind demos of Popover, Tooltip, Preview Card, Toast and Select. ([#423](https://github.com/vase-ui/vase-ui/pull/423))
- Port the Tailwind demos of the Forms page. ([#426](https://github.com/vase-ui/vase-ui/pull/426))
- Add the pointer features of Resizable. ([#455](https://github.com/vase-ui/vase-ui/pull/455))
- Add F6, the layout storage and the page of Resizable. ([#477](https://github.com/vase-ui/vase-ui/pull/477))
- Navigation Menu: warn in development for a top-level viewport with no positioner. ([#478](https://github.com/vase-ui/vase-ui/pull/478))
- Add Range Calendar. ([#496](https://github.com/vase-ui/vase-ui/pull/496))
- Add search to the site. ([#499](https://github.com/vase-ui/vase-ui/pull/499))
- Add the month and year views, the entry point and the page of Calendar. ([#502](https://github.com/vase-ui/vase-ui/pull/502))
- Add the other twelve demos of Calendar. ([#536](https://github.com/vase-ui/vase-ui/pull/536))
- Add Date Picker. ([#539](https://github.com/vase-ui/vase-ui/pull/539))
- Add Date Range Picker. ([#547](https://github.com/vase-ui/vase-ui/pull/547))
- Add Time Picker. ([#549](https://github.com/vase-ui/vase-ui/pull/549))

### Changed

- Raise the lowest supported version of Vue to 3.5.12. ([#81](https://github.com/vase-ui/vase-ui/pull/81))
- Use ECMAScript private members in the popup handle. The private members of a handle are not own properties. A method of a handle throws a `TypeError` on a proxy that is not from Vue. ([#382](https://github.com/vase-ui/vase-ui/pull/382))
- Combobox: Clarify label focus targets. ([#584](https://github.com/vase-ui/vase-ui/pull/584))
- Name Combobox.List and Combobox.Input in the KeepAlive rules of VUE-73. ([#585](https://github.com/vase-ui/vase-ui/pull/585))
- State how to contribute. ([#10](https://github.com/vase-ui/vase-ui/pull/10))
- State the rules of component pages and link the pages from the home page. ([#23](https://github.com/vase-ui/vase-ui/pull/23))
- Name the contributors whose commits have no account. ([#30](https://github.com/vase-ui/vase-ui/pull/30))
- Say that the repository takes no outside contributions for now. ([#45](https://github.com/vase-ui/vase-ui/pull/45))
- Correct six stale or missing sentences. ([#101](https://github.com/vase-ui/vase-ui/pull/101))
- Name only existing parts in the JSDoc of Field.Control. ([#144](https://github.com/vase-ui/vase-ui/pull/144))
- Give the site the look of the Base UI docs. ([#229](https://github.com/vase-ui/vase-ui/pull/229))
- Show additional types and documented defaults in the API reference. ([#258](https://github.com/vase-ui/vase-ui/pull/258))
- Make the text and the links of the demos about Vase UI. ([#263](https://github.com/vase-ui/vase-ui/pull/263))
- Keep the slots of a portal stable so its content does not render again. ([#277](https://github.com/vase-ui/vase-ui/pull/277))
- Keep the slots of the parts that wrap another part stable. ([#285](https://github.com/vase-ui/vase-ui/pull/285))
- Correct the comments that state a false rule, and add the missing third-party notice. ([#307](https://github.com/vase-ui/vase-ui/pull/307))
- Progress and Meter: record why the server HTML of a root names its label. ([#315](https://github.com/vase-ui/vase-ui/pull/315))
- Track mui/base-ui to 315eba7a. ([#319](https://github.com/vase-ui/vase-ui/pull/319))
- Stage each release with the dist-tag latest. ([#323](https://github.com/vase-ui/vase-ui/pull/323))
- Correct the parity reasons about $attrs and the Vue versions of hidden until-found. ([#325](https://github.com/vase-ui/vase-ui/pull/325))
- Record the Styling, Composition, Customization and TypeScript handbook pages. ([#343](https://github.com/vase-ui/vase-ui/pull/343))
- Show the Vase UI wordmark in place of the title text. ([#347](https://github.com/vase-ui/vase-ui/pull/347))
- Show a heading marker as a badge, and make every demo follow the site theme. ([#348](https://github.com/vase-ui/vase-ui/pull/348))
- Name vase-ui.com as the address of the site. ([#349](https://github.com/vase-ui/vase-ui/pull/349))
- Fieldset: say what the server HTML of a root with no legend names. ([#359](https://github.com/vase-ui/vase-ui/pull/359))
- Keep the generated index pages of the docs out of the parity scope. ([#372](https://github.com/vase-ui/vase-ui/pull/372))
- Render the fieldset as a checkbox group with as. ([#373](https://github.com/vase-ui/vase-ui/pull/373))
- State the guarantee. ([#374](https://github.com/vase-ui/vase-ui/pull/374))
- Fieldset: say what the id prop of a legend changes in the server HTML. ([#377](https://github.com/vase-ui/vase-ui/pull/377))
- Say when a portal part can go in AnimatePresence. ([#378](https://github.com/vase-ui/vase-ui/pull/378))
- Give every Base UI file under a mapped root a family or a reason. ([#400](https://github.com/vase-ui/vase-ui/pull/400))
- Correct small statements of the docs and the contributing guide. ([#406](https://github.com/vase-ui/vase-ui/pull/406))
- Say why the root of a labelled part assumes a label in the server HTML. ([#410](https://github.com/vase-ui/vase-ui/pull/410))
- Give every demo text a contrast of 4.5:1 or more in each state. ([#435](https://github.com/vase-ui/vase-ui/pull/435))
- Say when a slider names an id and when a radio group gives no input. ([#443](https://github.com/vase-ui/vase-ui/pull/443))
- Move the focus to the first invalid field after a failed submit. ([#453](https://github.com/vase-ui/vase-ui/pull/453))
- Say when the popup of Select enters the DOM. ([#462](https://github.com/vase-ui/vase-ui/pull/462))
- Give each landmark of the Forms page its own accessible name. ([#472](https://github.com/vase-ui/vase-ui/pull/472))
- Give each landmark of the Toast and Navigation Menu pages its own accessible name. ([#474](https://github.com/vase-ui/vase-ui/pull/474))
- Say when the popup of Combobox and Autocomplete enters and leaves the DOM. ([#480](https://github.com/vase-ui/vase-ui/pull/480))
- Show the mark without the words in the navigation bar. ([#482](https://github.com/vase-ui/vase-ui/pull/482))
- Give each demo of Date Field, Time Field and Time Clock a Tailwind variant. ([#491](https://github.com/vase-ui/vase-ui/pull/491))
- Mark a Preview or New part in the heading of its API reference. ([#508](https://github.com/vase-ui/vase-ui/pull/508))
- Show the same state look in both variants of each own demo. ([#519](https://github.com/vase-ui/vase-ui/pull/519))
- Make the mark in the navigation bar smaller. ([#538](https://github.com/vase-ui/vase-ui/pull/538))

### Fixed

- List the parts of an API reference in upstream's order. ([#62](https://github.com/vase-ui/vase-ui/pull/62))
- mergeProps: let a template bind the result of mergeProps. ([#63](https://github.com/vase-ui/vase-ui/pull/63))
- Complete the render pipeline for late parts, part styles and a default tag that changes. ([#72](https://github.com/vase-ui/vase-ui/pull/72))
- mergeProps: give no type error for correct code. ([#84](https://github.com/vase-ui/vase-ui/pull/84))
- Make the control that changed last the active control of a field. ([#85](https://github.com/vase-ui/vase-ui/pull/85))
- Collapsible: keep the id of a panel that replaces a panel. ([#88](https://github.com/vase-ui/vase-ui/pull/88))
- Write no empty style attribute in server HTML. ([#97](https://github.com/vase-ui/vase-ui/pull/97))
- Switch: clear the error of a field at a native reset. ([#117](https://github.com/vase-ui/vase-ui/pull/117))
- Close a popup for a press in a same-origin frame. ([#130](https://github.com/vase-ui/vase-ui/pull/130))
- Run every frame callback under a requestAnimationFrame that calls back at once. ([#161](https://github.com/vase-ui/vase-ui/pull/161))
- Accept the aria attributes of a part in a template. ([#172](https://github.com/vase-ui/vase-ui/pull/172))
- Radio Group: make a required group with no value invalid after blur. ([#179](https://github.com/vase-ui/vase-ui/pull/179))
- Move the tab stop of a composite to its active item. ([#203](https://github.com/vase-ui/vase-ui/pull/203))
- Give the #render slot of the light portal its children. ([#215](https://github.com/vase-ui/vase-ui/pull/215))
- Show the popups of the demos above the code blocks of the page. ([#247](https://github.com/vase-ui/vase-ui/pull/247))
- Select: add the Base UI cases of the root of Select. Align the selected item after option values change. ([#267](https://github.com/vase-ui/vase-ui/pull/267))
- Combobox: add the Base UI cases of the root of Combobox (2 of 5). Keep item keys through a filter and report the correct highlighted item. ([#271](https://github.com/vase-ui/vase-ui/pull/271))
- Attach the store of a popup root only when its render commits. ([#273](https://github.com/vase-ui/vase-ui/pull/273))
- Move the focus past an open popup to the element after its trigger. ([#282](https://github.com/vase-ui/vase-ui/pull/282))
- Follow the id of the popup element in the popup store, with the Base UI cases of the filtering of Menu. ([#284](https://github.com/vase-ui/vase-ui/pull/284))
- Menu: add the Base UI cases of the keys, the focus and the query of a filtered Menu. Keep the input focus state when it mounts or replaces an input. ([#288](https://github.com/vase-ui/vase-ui/pull/288))
- Give an open popup one place in the tab order, after its trigger. ([#291](https://github.com/vase-ui/vase-ui/pull/291))
- Count a press in the portal of a child popup as inside the parent popup. ([#293](https://github.com/vase-ui/vase-ui/pull/293))
- Select: skip the placement while KeepAlive holds the trigger out of the document. ([#296](https://github.com/vase-ui/vase-ui/pull/296))
- Combobox: hydrate the trigger beside the input with the attributes of the server render. ([#297](https://github.com/vase-ui/vase-ui/pull/297))
- Combobox: keep the field and the highlight when a focused input is replaced, and drop the popup's own id writer. ([#302](https://github.com/vase-ui/vase-ui/pull/302))
- Form: accept a form-submit listener with typed form values. ([#304](https://github.com/vase-ui/vase-ui/pull/304))
- Remove the label id when KeepAlive deactivates the label of Progress, Meter or Fieldset. ([#306](https://github.com/vase-ui/vase-ui/pull/306))
- Accept a typed listener on the generic parts. ([#308](https://github.com/vase-ui/vase-ui/pull/308))
- Navigation Menu: give the viewport in a positioner one root node. ([#309](https://github.com/vase-ui/vase-ui/pull/309))
- Find the element and check the #render slot after each render of a part. ([#313](https://github.com/vase-ui/vase-ui/pull/313))
- Menu: move the focus to the trigger on Shift+Tab when the root cancels the close. ([#317](https://github.com/vase-ui/vase-ui/pull/317))
- Dialog: return the focus of Dialog and Drawer when the popup closes, not when it unmounts. ([#320](https://github.com/vase-ui/vase-ui/pull/320))
- Combobox: render no aria-controls that names a missing popup. ([#321](https://github.com/vase-ui/vase-ui/pull/321))
- mergeProps: give the Vase UI event to a handler that a props function returns. ([#322](https://github.com/vase-ui/vase-ui/pull/322))
- Accept a generic component in the as prop. ([#324](https://github.com/vase-ui/vase-ui/pull/324))
- Remove the timing faults of the case that controls detached triggers from outside. Return the focus to the active trigger when the trigger changes in the task of the open. ([#326](https://github.com/vase-ui/vase-ui/pull/326))
- Select: unmount the positioner after the close when no popup renders. ([#327](https://github.com/vase-ui/vase-ui/pull/327))
- Close on an outside press before the pressed element's own listener runs. ([#330](https://github.com/vase-ui/vase-ui/pull/330))
- Collapsible: hide the panel in the frame where a late keyframe exit ends. ([#333](https://github.com/vase-ui/vase-ui/pull/333))
- Complete the prop and event rows of the API reference. ([#334](https://github.com/vase-ui/vase-ui/pull/334))
- Toast: pause the timers when the user leaves the page from a frame, and give the viewport one root node. ([#337](https://github.com/vase-ui/vase-ui/pull/337))
- Give each portal part one root node. ([#338](https://github.com/vase-ui/vase-ui/pull/338))
- Make expectType fail when the actual type is never. The Select page does not name `items` as a source of the `Value` type. ([#339](https://github.com/vase-ui/vase-ui/pull/339))
- Serve the site from vase-ui.com. ([#341](https://github.com/vase-ui/vase-ui/pull/341))
- Keep label and input registrations right when a part mounts while KeepAlive holds its branch. ([#342](https://github.com/vase-ui/vase-ui/pull/342))
- Collapsible: name the panel's own id in the server HTML of an open trigger. ([#351](https://github.com/vase-ui/vase-ui/pull/351))
- Combobox: follow the id of the list in the store. ([#354](https://github.com/vase-ui/vase-ui/pull/354))
- Give each popup part one root node. ([#355](https://github.com/vase-ui/vase-ui/pull/355))
- Name only a popup that exists in the aria-controls of every trigger. ([#356](https://github.com/vase-ui/vase-ui/pull/356))
- Keep the text that a user types into an input before hydration. ([#357](https://github.com/vase-ui/vase-ui/pull/357))
- Ignore a press inside a layer that opens later. ([#358](https://github.com/vase-ui/vase-ui/pull/358))
- Keep a popup open when the press ends at its own point after the trigger moved. ([#364](https://github.com/vase-ui/vase-ui/pull/364))
- mergeProps: keep a prevented handler of a child from skipping the handlers of an ancestor. ([#366](https://github.com/vase-ui/vase-ui/pull/366))
- Keep the ids of a part that mounts while KeepAlive holds it out of its owner. ([#368](https://github.com/vase-ui/vase-ui/pull/368))
- Field: take the first input in the document for a field with several inputs. ([#369](https://github.com/vase-ui/vase-ui/pull/369))
- Field: keep a control that KeepAlive holds out of the form and the label. ([#370](https://github.com/vase-ui/vase-ui/pull/370))
- Resizable: keep an item of a composite around the root in that composite. ([#376](https://github.com/vase-ui/vase-ui/pull/376))
- Return the focus to the outer trigger when a popup closes with a popup inside it. ([#379](https://github.com/vase-ui/vase-ui/pull/379))
- Keep a popup that mounts while KeepAlive holds its branch out of the document until the activation. ([#385](https://github.com/vase-ui/vase-ui/pull/385))
- Make the value of an empty year and month field in the calendar that its calendar prop names. ([#387](https://github.com/vase-ui/vase-ui/pull/387))
- Complete the open and the close of a popup that has no popup part. ([#388](https://github.com/vase-ui/vase-ui/pull/388))
- Radio Group: expose the first radio in the document after a keyed move. ([#397](https://github.com/vase-ui/vase-ui/pull/397))
- Tell a Vapor user how to give a part its element. ([#399](https://github.com/vase-ui/vase-ui/pull/399))
- Menu: activate no item for a release at the point of the press that opened the menu. ([#401](https://github.com/vase-ui/vase-ui/pull/401))
- Menu: focus the trigger of the open menu when a menubar menu closes for it. ([#404](https://github.com/vase-ui/vase-ui/pull/404))
- Take the state that a hidden input got before hydration, and the form state that the browser restores. ([#405](https://github.com/vase-ui/vase-ui/pull/405))
- Skip the layout reads of a part while KeepAlive holds it. ([#407](https://github.com/vase-ui/vase-ui/pull/407))
- Toast: reject once for a promise toast of a manager in two providers. ([#408](https://github.com/vase-ui/vase-ui/pull/408))
- Tabs: give a tab and its panel the id of each other in the server HTML. ([#409](https://github.com/vase-ui/vase-ui/pull/409))
- Combobox: select no item for a release at the point of the press that opened the popup. ([#413](https://github.com/vase-ui/vase-ui/pull/413))
- Take a move of 8 px or less after a trigger press as no drag. ([#414](https://github.com/vase-ui/vase-ui/pull/414))
- Emit no value change for the value that the part has. ([#415](https://github.com/vase-ui/vase-ui/pull/415))
- End the close of a popup whose portal a consumer removes with v-if. ([#419](https://github.com/vase-ui/vase-ui/pull/419))
- Context Menu: take a release within 8 px of the open point as no drag. ([#422](https://github.com/vase-ui/vase-ui/pull/422))
- Emit no value change for the text or empty set that Autocomplete and Combobox have. ([#424](https://github.com/vase-ui/vase-ui/pull/424))
- End the close and pass the press of a backdrop with no positioner. ([#425](https://github.com/vase-ui/vase-ui/pull/425))
- Date Field: take the value that the browser restores into the hidden input of a date or time field. ([#427](https://github.com/vase-ui/vase-ui/pull/427))
- Calendar: move the visible page to a focused date that is off it. ([#428](https://github.com/vase-ui/vase-ui/pull/428))
- Skip the layout reads of a part that mounts while KeepAlive holds it. ([#432](https://github.com/vase-ui/vase-ui/pull/432))
- Date Field: render the layouts that Node.js aborts on and that WebKit gives no year part. ([#433](https://github.com/vase-ui/vase-ui/pull/433))
- Drop a server id that the first client render of a part lacks. ([#434](https://github.com/vase-ui/vase-ui/pull/434))
- Follow a form reset in a control that mounts while KeepAlive holds it. ([#437](https://github.com/vase-ui/vase-ui/pull/437))
- Register a composite list item that mounts while KeepAlive holds its branch. ([#439](https://github.com/vase-ui/vase-ui/pull/439))
- Select: keep the popup element of a closed select. ([#442](https://github.com/vase-ui/vase-ui/pull/442))
- Keep a value that its hidden input sanitizes at a page show. ([#444](https://github.com/vase-ui/vase-ui/pull/444))
- Number Field: render the scrub area cursor in a portal element. ([#446](https://github.com/vase-ui/vase-ui/pull/446))
- Run the focus listener of a part that gets the focus in the millisecond of its mount. ([#447](https://github.com/vase-ui/vase-ui/pull/447))
- Autocomplete: put back the default text at a form reset while an inline completion shows. ([#448](https://github.com/vase-ui/vase-ui/pull/448))
- Calendar: apply minDate and maxDate to the first page and to each move of the pages. ([#450](https://github.com/vase-ui/vase-ui/pull/450))
- Combobox: keep the caret keys of a textarea input. ([#452](https://github.com/vase-ui/vase-ui/pull/452))
- Count the activation of a part that mounts in the flush that shows its KeepAlive branch. ([#454](https://github.com/vase-ui/vase-ui/pull/454))
- Navigation Menu: return the focus to the trigger when an inline viewport closes. ([#457](https://github.com/vase-ui/vase-ui/pull/457))
- Toast: name a toast that has a description and no title. ([#458](https://github.com/vase-ui/vase-ui/pull/458))
- Radio Group: give the input of the state, not of the history. ([#463](https://github.com/vase-ui/vase-ui/pull/463))
- Slider: keep the restored value of each thumb of a range slider. ([#465](https://github.com/vase-ui/vase-ui/pull/465))
- Submit and restore a select or combobox value that has a line break. ([#466](https://github.com/vase-ui/vase-ui/pull/466))
- Keep the attributes of a part when a consumer passes undefined. ([#467](https://github.com/vase-ui/vase-ui/pull/467))
- Slider: keep a form reset that waits while KeepAlive hides the slider. ([#470](https://github.com/vase-ui/vase-ui/pull/470))
- Combobox: keep Home and End for the text of an input in the popup. ([#471](https://github.com/vase-ui/vase-ui/pull/471))
- Start the held state of a part from its branch when it mounts while KeepAlive holds it. ([#473](https://github.com/vase-ui/vase-ui/pull/473))
- Correct the heading order and the scroll regions of the site, and check each built page with axe. ([#475](https://github.com/vase-ui/vase-ui/pull/475))
- Check the open popups of each demo with axe and the warning check. Give the demo popups accessible names and the scrollable dialog body a tab stop. ([#481](https://github.com/vase-ui/vase-ui/pull/481))
- Navigation Menu: name the navigation landmark of a popup. ([#483](https://github.com/vase-ui/vase-ui/pull/483))
- Radio Group: give no input inside a disabled fieldset. ([#484](https://github.com/vase-ui/vase-ui/pull/484))
- Keep a restored value when a part renders before the page show. ([#485](https://github.com/vase-ui/vase-ui/pull/485))
- Resizable: handle an invalid size in a given layout. ([#488](https://github.com/vase-ui/vase-ui/pull/488))
- Keep an item of a composite around Tabs, Accordion, Slider, OTP Field or Combobox chips in that composite. ([#494](https://github.com/vase-ui/vase-ui/pull/494))
- Follow each id that a Select or Navigation Menu trigger names. ([#495](https://github.com/vase-ui/vase-ui/pull/495))
- Keep the name of a part for a blank aria-label or aria-labelledby. ([#497](https://github.com/vase-ui/vase-ui/pull/497))
- Menu: follow the id of the highlighted item in the active descendant of Menu.Input. ([#500](https://github.com/vase-ui/vase-ui/pull/500))
- Treat an empty id as no id in every part. ([#501](https://github.com/vase-ui/vase-ui/pull/501))
- Move a popup between two detached hover triggers with no close. ([#503](https://github.com/vase-ui/vase-ui/pull/503))
- Context Menu: close every menu for Tab in a submenu. ([#504](https://github.com/vase-ui/vase-ui/pull/504))
- Number Field: render the scrub area cursor in the root node of its scrub area. ([#505](https://github.com/vase-ui/vase-ui/pull/505))
- Follow the id of the trigger that names a popup. ([#507](https://github.com/vase-ui/vase-ui/pull/507))
- Radio Group: follow a disabled fieldset around a radio. ([#510](https://github.com/vase-ui/vase-ui/pull/510))
- Move the tab stop of a composite off an item that becomes disabled. ([#511](https://github.com/vase-ui/vase-ui/pull/511))
- Resizable: show the state of a handle that has no panel on one side. ([#513](https://github.com/vase-ui/vase-ui/pull/513))
- Resizable: treat a null layout as a layout with no entries. ([#517](https://github.com/vase-ui/vase-ui/pull/517))
- Read a null value of Accordion, Toggle Group and Checkbox Group as an empty controlled value. ([#525](https://github.com/vase-ui/vase-ui/pull/525))
- Calendar: give the date parts their client labels after the hydration. ([#528](https://github.com/vase-ui/vase-ui/pull/528))
- Focus the trigger from Select.Label or Combobox.Label when no id names it. ([#530](https://github.com/vase-ui/vase-ui/pull/530))
- Take the restored input when a held part activates after the page show. ([#531](https://github.com/vase-ui/vase-ui/pull/531))
- Navigation Menu: name no viewport in aria-owns while KeepAlive holds it. ([#532](https://github.com/vase-ui/vase-ui/pull/532))
- Resizable: drop the stale server state attributes of the handle and the panel. ([#533](https://github.com/vase-ui/vase-ui/pull/533))
- Menu: read the id of Menu.List from its element. ([#534](https://github.com/vase-ui/vase-ui/pull/534))
- Count a blank ID reference of a consumer as not given. ([#537](https://github.com/vase-ui/vase-ui/pull/537))
- Move Tab past the focus guards of a popup that KeepAlive holds. ([#542](https://github.com/vase-ui/vase-ui/pull/542))
- Run a handle call of a part that mounts below a deactivated root. ([#543](https://github.com/vase-ui/vase-ui/pull/543))
- Read a null value of a multiple Select or Combobox as an empty controlled value. ([#544](https://github.com/vase-ui/vase-ui/pull/544))
- Disable each part in a disabled native fieldset. ([#545](https://github.com/vase-ui/vase-ui/pull/545))
- Calendar: show the browser's today after the hydration. ([#546](https://github.com/vase-ui/vase-ui/pull/546))
- Follow the id that a #render slot gives a popup title or description. ([#548](https://github.com/vase-ui/vase-ui/pull/548))
- Keep the focus in the search box after Escape and Tab. ([#550](https://github.com/vase-ui/vase-ui/pull/550))
- Field: follow the id that a #render slot gives the control. ([#551](https://github.com/vase-ui/vase-ui/pull/551))
- Time Clock: hydrate a date layout that Node and the browser format differently. ([#552](https://github.com/vase-ui/vase-ui/pull/552))
- Give each API reference page the same text in every build. ([#558](https://github.com/vase-ui/vase-ui/pull/558))
- Name the id that an element has now in each ID reference. ([#560](https://github.com/vase-ui/vase-ui/pull/560))
- Read the held state of each part from useKeepAliveState. A part that `KeepAlive` deactivates and shows again in the flush of its mount is not held after that show. ([#575](https://github.com/vase-ui/vase-ui/pull/575))
- Name the id that an element has now in the other ID references. ([#580](https://github.com/vase-ui/vase-ui/pull/580))
- Start the held state of each part from useKeepAliveState. A part that mounts while `KeepAlive` holds its branch starts its listeners, timers and observers at the activation. ([#588](https://github.com/vase-ui/vase-ui/pull/588))
- List each prop that a local of setup hid in the API reference. ([#591](https://github.com/vase-ui/vase-ui/pull/591))
- Move from the input to a chip only for an array value. ([#568](https://github.com/vase-ui/vase-ui/pull/568))
- Keep parents open after nested drags. ([#572](https://github.com/vase-ui/vase-ui/pull/572))
- Keep exposed members in source order. ([#587](https://github.com/vase-ui/vase-ui/pull/587))
- Keep search focus with restricted Firefox Tab order. ([#589](https://github.com/vase-ui/vase-ui/pull/589))
- Follow disabled fieldsets in button parts. ([#593](https://github.com/vase-ui/vase-ui/pull/593))
