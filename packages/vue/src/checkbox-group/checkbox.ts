import type { InjectionKey } from 'vue';
import type { CheckedPress } from '../common/checked';

/** A checkbox with a `value` in a group, while it is mounted. The properties are reactive. */
export interface GroupCheckbox {
  readonly value: string;
  readonly id: string;
  readonly element: HTMLInputElement;
  readonly disabled: boolean;
}

/** What a group gives to its checkboxes. The properties are reactive. */
export interface CheckboxGroupForCheckbox {
  readonly value: readonly string[];
  readonly disabled: boolean;
  /** The group has `allValues`, so a checkbox with `parent` is its parent checkbox. */
  readonly hasAllValues: boolean;
  readonly parent: {
    readonly checked: boolean;
    readonly indeterminate: boolean;
    /** The ids of the checkboxes that the parent controls. */
    readonly controls: string | undefined;
  };
  /** A press on the parent checkbox. `indeterminate` is the prop of the developer on it. */
  pressParent(indeterminate: boolean): CheckedPress;
  /** A press on the checkbox with `value`. */
  pressChild(value: string, checked: boolean): CheckedPress;
  /** The user changed the value. The checkbox calls it after the render of the change. */
  onEdit(): void;
  /** A native reset of a form that owns a checkbox of the group. The group acts one time. */
  onReset(event: Event): void;
  /** Adds a checkbox with a `value`. Returns the function that removes it. */
  addCheckbox(checkbox: GroupCheckbox): () => void;
}

export const checkboxGroupKey: InjectionKey<CheckboxGroupForCheckbox> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'checkbox group' : undefined,
);
