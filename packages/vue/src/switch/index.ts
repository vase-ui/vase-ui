import SwitchComponent from './Switch.vue';
import type * as T from './types';

/**
 * A control that the user can set to on or off.
 * Renders an `<input>` element with the type `checkbox` and the role `switch`.
 * @selector `:checked` The switch is on.
 * @selector `:disabled` The switch is disabled and out of the tab order.
 * @selector `[aria-disabled="true"]` The switch is disabled and stays in the tab order. `:enabled` also matches such an input, so select an enabled switch with `:not(:disabled, [aria-disabled="true"])`.
 * @selector `:required` The switch is required, not read-only, and does not stay in the tab order while disabled.
 * @selector `[aria-readonly="true"]` The switch is read-only.
 * @selector `[data-valid]` The field of the switch is valid.
 * @selector `[aria-invalid="true"]` The field of the switch is invalid.
 * @selector `[data-touched]` In a field, the focus left the switch.
 * @selector `[data-dirty]` In a field, the value differs from the first value.
 */
export const Switch: typeof SwitchComponent = SwitchComponent;
export namespace Switch {
  export type Props = T.SwitchProps;
  export type Emits = T.SwitchEmits;
  export type State = T.SwitchState;
  export type ChangeEventReason = T.SwitchChangeEventReason;
  export type ChangeEventDetails = T.SwitchChangeEventDetails;
}

export type * from './types';
