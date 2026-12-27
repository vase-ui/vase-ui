import DateFieldClear from './DateFieldClear.vue';
import DateFieldInput from './DateFieldInput.vue';
import DateFieldLiteral from './DateFieldLiteral.vue';
import DateFieldRoot from './DateFieldRoot.vue';
import DateFieldSegment from './DateFieldSegment.vue';
import type * as T from './types';

/**
 * Groups the parts of a date field and holds its value.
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
export const Root: typeof DateFieldRoot = DateFieldRoot;
export namespace Root {
  export type Props<Value extends T.DateFieldRootValue = T.DateFieldRootValue> =
    T.DateFieldRootProps<Value>;
  export type Emits<Value extends T.DateFieldRootValue = T.DateFieldRootValue> =
    T.DateFieldRootEmits<Value>;
  export type State = T.DateFieldRootState;
  export type Value = T.DateFieldRootValue;
  export type Granularity = T.DateFieldRootGranularity;
  export type ChangeEventReason = T.DateFieldRootChangeEventReason;
  export type ChangeEventDetails = T.DateFieldRootChangeEventDetails;
  export type CommitEventReason = T.DateFieldRootCommitEventReason;
  export type CommitEventDetails = T.DateFieldRootCommitEventDetails;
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
  export type Props = T.DateFieldInputProps;
  export type State = T.DateFieldInputState;
  export type Segment = T.DateFieldInputSegment;
}

/**
 * Edits one unit of the value. Its placeholder is the short name of a date unit, such as `mo` in
 * `en-US`, else `--`. Its `size` fits its greatest number and its placeholder. Add
 * `field-sizing: content` to its style to make its box follow the text.
 * Renders an `<input>` element.
 * @selector `[data-type]` The unit of the segment: `year`, `month`, `day`, `hour`, `minute`, `second` or `dayPeriod`.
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
  export type Props = T.DateFieldSegmentProps;
  export type State = T.DateFieldSegmentState;
}

/**
 * Shows a separator, an era or the name of a time zone.
 * Renders a `<span>` element.
 * @selector `[data-type]` The kind of the text: `literal` for a separator, `era` or `timeZoneName`.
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
  export type Props = T.DateFieldLiteralProps;
  export type State = T.DateFieldLiteralState;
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
  export type Props = T.DateFieldClearProps;
  export type State = T.DateFieldClearState;
}
