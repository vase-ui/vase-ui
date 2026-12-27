/// <reference lib="esnext.temporal" preserve="true" />
import type { HTMLAttributes } from 'vue';
import type { AsProps } from '../common/element';
import type { DateValue, DayOfWeek } from '../common/date-time/temporal';
import type { CalendarDateMatcher, CalendarVisibleDuration } from './types';

/** The props that `Calendar.Root` and `RangeCalendar.Root` share. */
export interface CalendarBaseProps extends AsProps, /* @vue-ignore */ Omit<HTMLAttributes, 'as'> {
  /**
   * The first month of the page. `v-model:month` binds it. The root shows it as it is, also when
   * it is out of `min` and `max`.
   */
  month?: Temporal.PlainYearMonth | undefined;
  /**
   * The first month of the page at the mount of an uncontrolled month. With none, the page holds
   * the focused day, else the first value, else today, and keeps to `min` and `max`.
   */
  defaultMonth?: Temporal.PlainYearMonth | undefined;
  /**
   * The day that the user focused last. It has the tab stop. `null` is no such day.
   * `v-model:focusedDate` binds it. A new day that the page does not show moves the page.
   */
  focusedDate?: Temporal.PlainDate | null | undefined;
  /** The focused day at the mount of an uncontrolled focused day. */
  defaultFocusedDate?: Temporal.PlainDate | null | undefined;
  /**
   * The number of months that the page shows.
   * @default 1
   */
  numberOfMonths?: number | undefined;
  /**
   * The navigation buttons move by `numberOfMonths` months, and not by one month.
   * @default false
   */
  pagedNavigation?: boolean | undefined;
  /**
   * Each month has six weeks, and five weeks with `broadcastCalendar`, so the grid keeps its height.
   * @default false
   */
  fixedWeeks?: boolean | undefined;
  /**
   * The days of the months around a month have a button. The default is `false`, and `true` with
   * `broadcastCalendar`. Two months of the page that share a day show it one time.
   */
  showOutsideDays?: boolean | undefined;
  /**
   * The first day of the week, from `1` for Monday to `7` for Sunday. The default is the first
   * day in the region of the locale, as CLDR gives it: `7` for `en-US`, `1` for `de-DE`. A locale
   * with no region takes its likely region. The broadcast calendar always starts on Monday.
   */
  firstDayOfWeek?: DayOfWeek | undefined;
  /**
   * The day of January that is always in week 1, from `1` to `7`. The default is `4` for weeks
   * that start on Monday, which gives the ISO 8601 week number, and `1` for weeks that start on
   * another day.
   */
  firstWeekContainsDate?: DayOfWeek | undefined;
  /**
   * The grid shows the broadcast calendar: weeks from Monday, and a month of the 4 or 5 weeks from
   * the Monday of the week that holds its first day. It needs the Gregorian calendar.
   * @default false
   */
  broadcastCalendar?: boolean | undefined;
  /**
   * One page of whole weeks, `{ weeks: 2 }`, or one row of days, `{ days: 5 }`, in place of a
   * month. The navigation buttons move by this duration.
   */
  visibleDuration?: CalendarVisibleDuration | undefined;
  /** The first day that the user can select. An earlier day is disabled. */
  min?: DateValue | undefined;
  /** The last day that the user can select. A later day is disabled. It wins over `min`. */
  max?: DateValue | undefined;
  /** The days that take no focus and no selection. */
  disabledDates?: CalendarDateMatcher | undefined;
  /** The days that take the focus and no selection. */
  unavailableDates?: CalendarDateMatcher | undefined;
  /** The days that have no button. */
  hiddenDates?: CalendarDateMatcher | undefined;
  /**
   * A day that a rule matches has a `data-*` attribute in kebab case with the name of the rule, and
   * `state.modifiers[name]` is `true`. The names of the day attributes are reserved.
   */
  modifiers?: Record<string, CalendarDateMatcher> | undefined;
  /**
   * The day that is today. With none, the root reads the clock after the mount, in the zone of a
   * zoned value. The server HTML then has no today. A server that knows the day of the visitor
   * gives it here.
   */
  today?: DateValue | undefined;
  /** The locale of each text. With none, the nearest `LocaleProvider`, else `en-US`. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * The calendar of the grid, such as `gregory` or `persian`. The default is the calendar of a
   * value that is not ISO, else `gregory`. The value keeps its own calendar.
   */
  calendar?: string | undefined;
  /**
   * The user cannot change the calendar, and no part of it takes the focus.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * The user cannot select a day. The days take the focus, and the buttons move the page.
   * @default false
   */
  readonly?: boolean | undefined;
  /**
   * The value of the calendar is not valid.
   * @default false
   */
  invalid?: boolean | undefined;
  /**
   * The day that has the tab stop takes the focus at the mount.
   * @default false
   */
  autofocus?: boolean | undefined;
}
