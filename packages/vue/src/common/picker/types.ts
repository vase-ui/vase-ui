import type {
  PopoverPopupProps,
  PopoverPopupState,
  PopoverPositionerProps,
  PopoverPositionerState,
  PopoverTriggerProps,
  PopoverTriggerState,
} from '../../popover/types';
import type { OwnedKeys } from './field';

type TriggerOwned = OwnedKeys<
  PopoverTriggerProps,
  'disabled' | 'handle' | 'payload' | 'openOnHover' | 'delay' | 'closeDelay'
>;

export interface PickerTriggerProps extends /* @vue-ignore */ Omit<
  PopoverTriggerProps,
  TriggerOwned
> {
  /**
   * The user cannot press the trigger. A disabled or read-only picker also disables it.
   * @default false
   */
  disabled?: boolean | undefined;
}

export interface PickerTriggerState extends PopoverTriggerState {}

export interface PickerPositionerProps extends /* @vue-ignore */ Omit<
  PopoverPositionerProps,
  OwnedKeys<PopoverPositionerProps, 'anchor' | 'align'>
> {
  /**
   * The anchor of the popup. The default is the first field of the picker, the box around the two
   * fields of a range, or the trigger with no field.
   */
  anchor?: PopoverPositionerProps['anchor'] | undefined;
  /**
   * The alignment of the popup on the side of the anchor.
   * @default 'start'
   */
  align?: PopoverPositionerProps['align'] | undefined;
}

export interface PickerPositionerState extends PopoverPositionerState {}

export interface PickerPopupProps extends /* @vue-ignore */ Omit<
  PopoverPopupProps,
  OwnedKeys<PopoverPopupProps, 'initialFocus'>
> {
  /**
   * The element that gets the focus at the open. The default is the first calendar, list, column or
   * clock in the popup, else the default of `Popover.Popup`. `true`, `null` and a function that
   * gives one of them ask for that default. `false` moves no focus.
   */
  initialFocus?: PopoverPopupProps['initialFocus'] | undefined;
}

export interface PickerPopupState extends PopoverPopupState {}
