import { inject, provide, type Ref } from 'vue';
import { hasName } from '../common/name';
import { fieldsetKey } from '../fieldset/part';
import { fieldKey, useFieldControl, type FieldForControl, type NativeControl } from './control';

/**
 * Gives the items of a group their field. They show the state and the descriptions of `field`. The
 * group is the control of `field`, so they get no label and no id, and they tell it only a new `id`,
 * which the control of the group can read.
 */
export function provideItemField(
  field: FieldForControl,
  own: Pick<FieldForControl, 'disabled' | 'name' | 'setControl'>,
) {
  provide(fieldKey, {
    get disabled() {
      return own.disabled;
    },
    get name() {
      return own.name;
    },
    controlId: undefined,
    hasLabel: false,
    setGivenId() {},
    onIdChange: () => field.onIdChange(),
    labelId: undefined,
    labelledBy: undefined,
    get describedBy() {
      return field.describedBy;
    },
    get state() {
      return field.state;
    },
    setControl: own.setControl,
    watchValue() {},
    onEdit() {},
    onLeave() {},
    onReset() {},
  });
}

/** A group that is the control of its field: a checkbox group or a radio group. */
export function useFieldGroup(group: {
  element: Readonly<Ref<HTMLElement | null>>;
  /** The group is disabled, by each cause. */
  disabled: () => boolean;
  /** The group is disabled by its own prop or by a fieldset, not by its field. */
  ownDisabled: () => boolean;
  readOnly: () => boolean;
  inputs: () => readonly NativeControl[];
  focusElement?: () => HTMLElement | undefined;
  /** The `name` of the group, for a field with no name. */
  name?: () => string | undefined;
  /** The value in the values of `form`, when it is not the value that the group gives the field. */
  formValue?: (form: HTMLFormElement) => unknown;
  /** In `blur` mode, a leave counts a missing value. */
  countsMissingAtLeave?: boolean;
}) {
  const field = inject(fieldKey, null);
  const fieldset = inject(fieldsetKey, null);

  useFieldControl(field, group.element, (el) => ({
    element: el,
    get id() {
      return el.id;
    },
    get name() {
      return group.name?.();
    },
    get disabled() {
      return group.ownDisabled();
    },
    get readOnly() {
      return group.readOnly();
    },
    get inputs() {
      return group.inputs();
    },
    get focusElement() {
      return group.focusElement?.();
    },
    ...(group.formValue && { formValue: group.formValue }),
    countsMissingAtLeave: group.countsMissingAtLeave,
  }));

  if (field) {
    provideItemField(field, {
      get disabled() {
        return group.disabled();
      },
      get name() {
        return field.name;
      },
      setControl: () => () => {},
    });
  }

  return {
    field,
    /** The `aria-labelledby` of the group, when no attribute of the developer names it. */
    labelledBy(attrs: Record<string, unknown>) {
      if (hasName(attrs)) return undefined;
      return field?.labelId ?? fieldset?.legendId;
    },
    onFocusout(event: FocusEvent) {
      // A move of the focus between two items of the group is not a leave.
      if (!group.element.value?.contains(event.relatedTarget as Node | null)) {
        field?.onLeave(event.target as Element);
      }
    },
  };
}
