import type { DateValue } from '../common/date-time/temporal';
import PickerPopup from '../common/picker/PickerPopup.vue';
import PickerPositioner from '../common/picker/PickerPositioner.vue';
import PickerTrigger from '../common/picker/PickerTrigger.vue';
import DateRangePickerCalendar from './DateRangePickerCalendar.vue';
import DateRangePickerEndField from './DateRangePickerEndField.vue';
import DateRangePickerRoot from './DateRangePickerRoot.vue';
import DateRangePickerStartField from './DateRangePickerStartField.vue';
import type * as T from './types';

/**
 * Groups the parts of the picker and holds its range. It renders `Popover.Root`, so each part of
 * Popover, such as `Popover.Portal` and `Popover.Close`, works in it.
 * Renders no element.
 */
export const Root: typeof DateRangePickerRoot = DateRangePickerRoot;
export namespace Root {
  export type Props<Value extends DateValue = DateValue> = T.DateRangePickerRootProps<Value>;
  export type Emits<Value extends DateValue = DateValue> = T.DateRangePickerRootEmits<Value>;
  export type State = T.DateRangePickerRootState;
  export type Value<Value extends DateValue = DateValue> = T.DateRangePickerRootValue<Value>;
  export type Granularity = T.DateRangePickerRootGranularity;
  export type ChangeEventReason = T.DateRangePickerRootChangeEventReason;
  export type ChangeEventDetails = T.DateRangePickerRootChangeEventDetails;
  export type CommitEventReason = T.DateRangePickerRootCommitEventReason;
  export type CommitEventDetails = T.DateRangePickerRootCommitEventDetails;
  export type OpenChangeEventReason = T.DateRangePickerRootOpenChangeEventReason;
  export type OpenChangeEventDetails = T.DateRangePickerRootOpenChangeEventDetails;
}

/**
 * The field of the first day: `DateField.Root` with the start of the range. It takes the other
 * props of `DateField.Root`, such as `id`, and it has the selectors of that part. Its form input has
 * the name `startName`. Alt+ArrowDown in it opens the popup.
 * Renders a `<div>` element with a hidden form `<input>` element in it.
 */
export const StartField: typeof DateRangePickerStartField = DateRangePickerStartField;
export namespace StartField {
  export type Props = T.DateRangePickerStartFieldProps;
  export type State = T.DateRangePickerStartFieldState;
}

/**
 * The field of the last day: `DateField.Root` with the end of the range. It takes the other props
 * of `DateField.Root`, such as `id`, and it has the selectors of that part. Its form input has the
 * name `endName`. An end before the start makes it invalid. Alt+ArrowDown in it opens the popup.
 * Renders a `<div>` element with a hidden form `<input>` element in it.
 */
export const EndField: typeof DateRangePickerEndField = DateRangePickerEndField;
export namespace EndField {
  export type Props = T.DateRangePickerEndFieldProps;
  export type State = T.DateRangePickerEndFieldState;
}

/**
 * A button that opens the popup: `Popover.Trigger` of the picker. The `text` of its slots is the
 * range in the locale, or `undefined` while an end has no value.
 * Renders a `<button>` element.
 * @selector `[aria-expanded="true"]` The popup is open.
 * @selector `[data-pressed]` The popup is open, and a press on the trigger or Alt+ArrowDown in a field opened it.
 * @selector `:disabled` The trigger is a native button, and the trigger or the picker is disabled or read-only.
 * @selector `[aria-disabled="true"]` The trigger is another element, and the trigger or the picker is disabled or read-only.
 */
export const Trigger: typeof PickerTrigger = PickerTrigger;
export namespace Trigger {
  export type Props = T.DateRangePickerTriggerProps;
  export type State = T.DateRangePickerTriggerState;
}

/**
 * Places the popup at the two fields: `Popover.Positioner` of the picker.
 * Renders a `<div>` element.
 * @selector `[data-side]` The side of the anchor that the popup is on: `top`, `bottom`, `left`, `right`, `inline-start` or `inline-end`.
 * @selector `[data-align]` The alignment of the popup on that side: `start`, `center` or `end`.
 * @selector `[data-anchor-hidden]` The anchor is out of the view.
 * @cssVariable `--anchor-width` The width of the anchor.
 * @cssVariable `--anchor-height` The height of the anchor.
 * @cssVariable `--available-width` The width that the popup has before it goes out of its collision boundary.
 * @cssVariable `--available-height` The height that the popup has before it goes out of its collision boundary.
 * @cssVariable `--transform-origin` The point that the popup grows from, for the `transform-origin` of the popup. It is on the edge of the anchor, at the aligned edge of the popup or at the center of the anchor.
 */
export const Positioner: typeof PickerPositioner = PickerPositioner;
export namespace Positioner {
  export type Props = T.DateRangePickerPositionerProps;
  export type State = T.DateRangePickerPositionerState;
}

/**
 * The container of the calendar: `Popover.Popup` of the picker. It gives the focus to the
 * calendar at each open.
 * Renders a `<div>` element.
 * @selector `[data-side]` The side of the anchor that the popup is on: `top`, `bottom`, `left`, `right`, `inline-start` or `inline-end`.
 * @selector `[data-align]` The alignment of the popup on that side: `start`, `center` or `end`.
 * @selector `[data-instant]` The popup changes with no animation: `click` after a key opened it, `dismiss` after Escape or a back gesture closed it, or `focus` after the focus left it.
 * @selector `[hidden]` The popup is closed, and `keepMounted` of `Popover.Portal` keeps it in the DOM.
 */
export const Popup: typeof PickerPopup = PickerPopup;
export namespace Popup {
  export type Props = T.DateRangePickerPopupProps;
  export type State = T.DateRangePickerPopupState;
}

/**
 * The calendar of the picker: `RangeCalendar.Root` with the range of the picker. It takes the other
 * props and events of `RangeCalendar.Root`, such as `minDays` and `monthChange`, and it has the
 * selectors of that part. The press that gives the second end, or a drag, closes the popup when
 * `closeOnSelect` of the root allows it.
 * Renders a `<div>` element.
 */
export const Calendar: typeof DateRangePickerCalendar = DateRangePickerCalendar;
export namespace Calendar {
  export type Props = T.DateRangePickerCalendarProps;
  export type State = T.DateRangePickerCalendarState;
}
