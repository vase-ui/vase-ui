import PickerPopup from '../common/picker/PickerPopup.vue';
import PickerPositioner from '../common/picker/PickerPositioner.vue';
import PickerTrigger from '../common/picker/PickerTrigger.vue';
import DatePickerCalendar from './DatePickerCalendar.vue';
import DatePickerField from './DatePickerField.vue';
import DatePickerRoot from './DatePickerRoot.vue';
import DatePickerTimeField from './DatePickerTimeField.vue';
import type * as T from './types';

/**
 * Groups the parts of the picker and holds its value. It renders `Popover.Root`, so each part of
 * Popover, such as `Popover.Portal` and `Popover.Close`, works in it.
 * Renders no element.
 */
export const Root: typeof DatePickerRoot = DatePickerRoot;
export namespace Root {
  export type Props<Value extends T.DatePickerRootValue = T.DatePickerRootValue> =
    T.DatePickerRootProps<Value>;
  export type Emits<Value extends T.DatePickerRootValue = T.DatePickerRootValue> =
    T.DatePickerRootEmits<Value>;
  export type State = T.DatePickerRootState;
  export type Value = T.DatePickerRootValue;
  export type Granularity = T.DatePickerRootGranularity;
  export type ChangeEventReason = T.DatePickerRootChangeEventReason;
  export type ChangeEventDetails = T.DatePickerRootChangeEventDetails;
  export type CommitEventReason = T.DatePickerRootCommitEventReason;
  export type CommitEventDetails = T.DatePickerRootCommitEventDetails;
  export type OpenChangeEventReason = T.DatePickerRootOpenChangeEventReason;
  export type OpenChangeEventDetails = T.DatePickerRootOpenChangeEventDetails;
}

/**
 * The field of the picker: `DateField.Root` with the value of the picker. It takes the other props
 * of `DateField.Root`, such as `id`, and it has the selectors of that part. Its form input gives the
 * value to a form. Alt+ArrowDown in it opens the popup.
 * Renders a `<div>` element with a hidden form `<input>` element in it.
 */
export const Field: typeof DatePickerField = DatePickerField;
export namespace Field {
  export type Props = T.DatePickerFieldProps;
  export type State = T.DatePickerFieldState;
}

/**
 * A button that opens the popup: `Popover.Trigger` of the picker. The `text` of its slots is the
 * value in the locale, or `undefined` with no value.
 * Renders a `<button>` element.
 * @selector `[aria-expanded="true"]` The popup is open.
 * @selector `[data-pressed]` The popup is open, and a press on the trigger or Alt+ArrowDown in the field opened it.
 * @selector `:disabled` The trigger is a native button, and the trigger or the picker is disabled or read-only.
 * @selector `[aria-disabled="true"]` The trigger is another element, and the trigger or the picker is disabled or read-only.
 */
export const Trigger: typeof PickerTrigger = PickerTrigger;
export namespace Trigger {
  export type Props = T.DatePickerTriggerProps;
  export type State = T.DatePickerTriggerState;
}

/**
 * Places the popup at the field: `Popover.Positioner` of the picker.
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
  export type Props = T.DatePickerPositionerProps;
  export type State = T.DatePickerPositionerState;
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
  export type Props = T.DatePickerPopupProps;
  export type State = T.DatePickerPopupState;
}

/**
 * The calendar of the picker: `Calendar.Root` with the value of the picker. It takes the other
 * props and events of `Calendar.Root`, such as `numberOfMonths` and `monthChange`, and it has the
 * selectors of that part. A pick closes the popup when `closeOnSelect` of the root allows it.
 * Renders a `<div>` element.
 */
export const Calendar: typeof DatePickerCalendar = DatePickerCalendar;
export namespace Calendar {
  export type Props = T.DatePickerCalendarProps;
  export type State = T.DatePickerCalendarState;
}

/**
 * A field for the time of the value: `TimeField.Root` with the value of the picker. It takes the
 * other props of `TimeField.Root`, such as `step`, and it has the selectors of that part. It gives
 * no value to a form, and a `Field` around the picker does not name it.
 * Renders a `<div>` element with a hidden form `<input>` element in it.
 */
export const TimeField: typeof DatePickerTimeField = DatePickerTimeField;
export namespace TimeField {
  export type Props = T.DatePickerTimeFieldProps;
  export type State = T.DatePickerTimeFieldState;
}
