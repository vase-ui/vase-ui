/// <reference lib="esnext.temporal" preserve="true" />
import type { ChangeEventDetails } from '../common/changeEventDetails';
import type { CalendarBaseProps } from '../calendar/baseProps';
import type { CalendarRootState } from '../calendar/types';
import type { DateValue } from '../common/date-time/temporal';

/** The first and the last day of a range. A range in progress has its first day and `null`. */
export type RangeCalendarRootValue<Value extends DateValue = Temporal.PlainDate> = [
  start: Value | null,
  end: Value | null,
];

/**
 * - `day-press`: a press on a day.
 * - `drag`: a drag over the days.
 * - `keyboard`: a key in the grid, or Escape.
 * - `month-change`: a press on a navigation button, or a change of a select.
 * - `none`: a day got the focus.
 */
export type RangeCalendarRootChangeEventReason =
  'day-press' | 'drag' | 'keyboard' | 'month-change' | 'none';

export type RangeCalendarRootChangeEventDetails =
  ChangeEventDetails<RangeCalendarRootChangeEventReason>;

export interface RangeCalendarRootProps<
  Value extends DateValue = Temporal.PlainDate,
> extends CalendarBaseProps {
  /**
   * The first and the last day of the range. `v-model` binds it. `[start, null]` is a range in
   * progress, and `[null, null]` is no range. A new end has the kind, the time, the zone and the
   * calendar of the end that it replaces, else of the other end, else of `defaultValue`, else of the
   * last end. With none of them, it is a `Temporal.PlainDate`.
   */
  modelValue?: readonly [Value | null, Value | null] | undefined;
  /** The range at the mount of an uncontrolled calendar. It also gives the kind of a new end. */
  defaultValue?: readonly [Value | null, Value | null] | undefined;
  /**
   * The least number of days of a range. The two ends count. A press that makes a shorter range
   * starts a new range.
   */
  minDays?: number | undefined;
  /**
   * The greatest number of days of a range. The two ends count. A press that makes a longer range
   * starts a new range, and a drag stops at this number.
   */
  maxDays?: number | undefined;
  /**
   * A range can cross a day that is disabled or unavailable. That day is then in the range and not
   * selected. Without it, a drag stops before such a day.
   * @default false
   */
  allowNonContiguousRanges?: boolean | undefined;
}

export interface RangeCalendarRootEmits<Value extends DateValue = Temporal.PlainDate> {
  /** The user changes the range. `details.cancel()` keeps the range as it is. */
  valueChange: [value: RangeCalendarRootValue<Value>, details: RangeCalendarRootChangeEventDetails];
  /** Comes after `valueChange`, unless a listener cancels the change. `v-model` uses it. */
  'update:modelValue': [value: RangeCalendarRootValue<Value>];
  /** The user moves the page. `details.cancel()` keeps the page. */
  monthChange: [month: Temporal.PlainYearMonth, details: RangeCalendarRootChangeEventDetails];
  /** Comes after `monthChange`, and for a move with no user event. `v-model:month` uses it. */
  'update:month': [month: Temporal.PlainYearMonth];
  /** A day gets the focus, or a key moves it. `details.cancel()` keeps the focused day. */
  focusedDateChange: [date: Temporal.PlainDate, details: RangeCalendarRootChangeEventDetails];
  /** Comes after `focusedDateChange`, and for a move with no user event. `v-model:focusedDate` uses it. */
  'update:focusedDate': [date: Temporal.PlainDate];
}

export interface RangeCalendarRootState extends CalendarRootState {
  /** The user picked the first day and not yet the last day, or drags a range. */
  selecting: boolean;
}
