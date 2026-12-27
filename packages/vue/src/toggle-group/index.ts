import ToggleGroupComponent from './ToggleGroup.vue';
import type * as T from './types';

/**
 * Provides a shared state to a series of toggle buttons.
 * Renders a `<div>` element.
 * @selector `[data-orientation]` The orientation of the group: `horizontal` or `vertical`.
 * @selector `[data-disabled]` The group is disabled by its prop, a toolbar or a fieldset.
 */
export const ToggleGroup: typeof ToggleGroupComponent = ToggleGroupComponent;
export namespace ToggleGroup {
  export type Props<Value extends string = string> = T.ToggleGroupProps<Value>;
  export type Emits<Value extends string = string> = T.ToggleGroupEmits<Value>;
  export type State = T.ToggleGroupState;
  export type ChangeEventReason = T.ToggleGroupChangeEventReason;
  export type ChangeEventDetails = T.ToggleGroupChangeEventDetails;
}

export type * from './types';
