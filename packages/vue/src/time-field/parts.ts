import DateFieldClear from '../date-field/DateFieldClear.vue';
import DateFieldInput from '../date-field/DateFieldInput.vue';
import DateFieldLiteral from '../date-field/DateFieldLiteral.vue';
import DateFieldSegment from '../date-field/DateFieldSegment.vue';
import TimeFieldRoot from './TimeFieldRoot.vue';
import type * as T from './types';

/**
 * Groups the parts of a time field and holds its value.
 * Renders a `<div>` element with a hidden form `<input>` element in it.
 * @selector `[data-empty]` No segment has a number.
 * @selector `[data-complete]` Each segment has a number, so the field has a value.
 * @selector `[data-disabled]` The field, its `Field` or a fieldset around it is disabled.
 * @selector `[data-readonly]` The field is read-only.
 * @selector `[data-required]` The field is required.
 * @selector `[data-valid]` The field is in a `Field` that is valid.
 * @selector `[data-invalid]` The field is in a `Field` that is invalid.
 * @selector `[data-touched]` The field is in a `Field` that is touched.
 * @selector `[data-dirty]` The field is in a `Field` that is dirty.
 * @selector `[data-filled]` The field is in a `Field` that has a value.
 */
export const Root: typeof TimeFieldRoot = TimeFieldRoot;
export namespace Root {
  export type Props<Value extends T.TimeFieldRootValue = Temporal.PlainTime> =
    T.TimeFieldRootProps<Value>;
  export type Emits<Value extends T.TimeFieldRootValue = Temporal.PlainTime> =
    T.TimeFieldRootEmits<Value>;
  export type State = T.TimeFieldRootState;
  export type Value = T.TimeFieldRootValue;
  export type Granularity = T.TimeFieldRootGranularity;
  export type ChangeEventReason = T.TimeFieldRootChangeEventReason;
  export type ChangeEventDetails = T.TimeFieldRootChangeEventDetails;
  export type CommitEventReason = T.TimeFieldRootCommitEventReason;
  export type CommitEventDetails = T.TimeFieldRootCommitEventDetails;
}

/**
 * Holds the segments and the literals of the field.
 * Renders a `<div>` element.
 * @selector `[data-empty]` No segment has a number.
 * @selector `[data-complete]` Each segment has a number, so the field has a value.
 * @selector `[data-disabled]` The field, its `Field` or a fieldset around it is disabled.
 * @selector `[data-readonly]` The field is read-only.
 * @selector `[data-required]` The field is required.
 * @selector `[data-valid]` The field is in a `Field` that is valid.
 * @selector `[data-invalid]` The field is in a `Field` that is invalid.
 * @selector `[data-touched]` The field is in a `Field` that is touched.
 * @selector `[data-dirty]` The field is in a `Field` that is dirty.
 * @selector `[data-filled]` The field is in a `Field` that has a value.
 */
export const Input: typeof DateFieldInput = DateFieldInput;
export namespace Input {
  export type Props = T.TimeFieldInputProps;
  export type State = T.TimeFieldInputState;
  export type Segment = T.TimeFieldInputSegment;
}

/**
 * Edits one unit of the value. Its placeholder is `--`. Its `size` fits its greatest number and
 * its placeholder. Add `field-sizing: content` to its style to make its box follow the text.
 * Renders an `<input>` element.
 * @selector `[data-type]` The unit of the segment: `hour`, `minute`, `second` or `dayPeriod`.
 * @selector `:placeholder-shown` The segment has no number.
 * @selector `[data-empty]` No segment has a number.
 * @selector `[data-complete]` Each segment has a number, so the field has a value.
 * @selector `:disabled` The field, its `Field` or a fieldset around it is disabled.
 * @selector `:read-only` The field is read-only or disabled.
 * @selector `[aria-required="true"]` The field is required.
 * @selector `[aria-invalid="true"]` The field is in a `Field` that is invalid.
 * @selector `[data-valid]` The field is in a `Field` that is valid.
 * @selector `[data-touched]` The field is in a `Field` that is touched.
 * @selector `[data-dirty]` The field is in a `Field` that is dirty.
 * @selector `[data-filled]` The field is in a `Field` that has a value.
 */
export const Segment: typeof DateFieldSegment = DateFieldSegment;
export namespace Segment {
  export type Props = T.TimeFieldSegmentProps;
  export type State = T.TimeFieldSegmentState;
}

/**
 * Shows a separator or the name of a time zone.
 * Renders a `<span>` element.
 * @selector `[data-type]` The kind of the text: `literal` for a separator, or `timeZoneName`.
 * @selector `[data-empty]` No segment has a number.
 * @selector `[data-complete]` Each segment has a number, so the field has a value.
 * @selector `[data-disabled]` The field, its `Field` or a fieldset around it is disabled.
 * @selector `[data-readonly]` The field is read-only.
 * @selector `[data-required]` The field is required.
 * @selector `[data-valid]` The field is in a `Field` that is valid.
 * @selector `[data-invalid]` The field is in a `Field` that is invalid.
 * @selector `[data-touched]` The field is in a `Field` that is touched.
 * @selector `[data-dirty]` The field is in a `Field` that is dirty.
 * @selector `[data-filled]` The field is in a `Field` that has a value.
 */
export const Literal: typeof DateFieldLiteral = DateFieldLiteral;
export namespace Literal {
  export type Props = T.TimeFieldLiteralProps;
  export type State = T.TimeFieldLiteralState;
}

/**
 * Empties the field and gives the focus to the first segment.
 * Renders a `<button>` element.
 * @selector `:disabled` The button is a native button, and the field is empty, read-only or disabled, or the button has `disabled`.
 * @selector `[aria-disabled="true"]` The button is another element, and the field is empty, read-only or disabled, or the button has `disabled`.
 * @selector `[data-empty]` No segment has a number.
 * @selector `[data-complete]` Each segment has a number, so the field has a value.
 * @selector `[data-readonly]` The field is read-only.
 * @selector `[data-required]` The field is required.
 * @selector `[data-valid]` The field is in a `Field` that is valid.
 * @selector `[data-invalid]` The field is in a `Field` that is invalid.
 * @selector `[data-touched]` The field is in a `Field` that is touched.
 * @selector `[data-dirty]` The field is in a `Field` that is dirty.
 * @selector `[data-filled]` The field is in a `Field` that has a value.
 */
export const Clear: typeof DateFieldClear = DateFieldClear;
export namespace Clear {
  export type Props = T.TimeFieldClearProps;
  export type State = T.TimeFieldClearState;
}
