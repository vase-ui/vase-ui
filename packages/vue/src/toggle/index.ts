import ToggleComponent from './Toggle.vue';
import type * as T from './types';

/**
 * A two-state button that can be on or off.
 * Renders a `<button>` element.
 * @selector `[aria-pressed="true"]` The toggle is pressed.
 * @selector `:disabled` The toggle is disabled, and it is a native button out of the tab order.
 * @selector `[aria-disabled="true"]` The toggle is disabled, and it stays in the tab order or is not a native button. `:enabled` also matches such a native button, so select an enabled toggle with `:not(:disabled, [aria-disabled="true"])`.
 */
export const Toggle: typeof ToggleComponent = ToggleComponent;
export namespace Toggle {
  export type Props<Value extends string = string> = T.ToggleProps<Value>;
  export type Emits = T.ToggleEmits;
  export type State = T.ToggleState;
  export type ChangeEventReason = T.ToggleChangeEventReason;
  export type ChangeEventDetails = T.ToggleChangeEventDetails;
}

export type * from './types';
