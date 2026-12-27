import InputComponent from './Input.vue';
import type * as T from './types';

/**
 * A native input element that works with Field.
 * Renders an `<input>` element.
 * @selector `:disabled` The input is disabled.
 * @selector `:read-only` The input is read-only or disabled.
 * @selector `[data-filled]` In a field, the input has text.
 * @selector `[data-valid]` The field of the input is valid.
 * @selector `[aria-invalid="true"]` The field of the input is invalid.
 * @selector `[data-touched]` In a field, the focus left the input.
 * @selector `[data-dirty]` In a field, the text differs from the first text.
 */
export const Input: typeof InputComponent = InputComponent;
export namespace Input {
  export type Props = T.InputProps;
  export type Emits = T.InputEmits;
  export type State = T.InputState;
  export type ChangeEventReason = T.InputChangeEventReason;
  export type ChangeEventDetails = T.InputChangeEventDetails;
}

export type * from './types';
