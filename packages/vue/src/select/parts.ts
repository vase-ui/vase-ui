import SelectRoot from './SelectRoot.vue';
import SelectLabel from './SelectLabel.vue';
import SelectTrigger from './SelectTrigger.vue';
import SelectValue from './SelectValue.vue';
import SelectIcon from './SelectIcon.vue';
import SelectPortal from './SelectPortal.vue';
import SelectBackdrop from './SelectBackdrop.vue';
import SelectPositioner from './SelectPositioner.vue';
import SelectPopup from './SelectPopup.vue';
import SelectArrow from './SelectArrow.vue';
import SelectList from './SelectList.vue';
import SelectItem from './SelectItem.vue';
import SelectItemText from './SelectItemText.vue';
import SelectGroup from './SelectGroup.vue';
import SelectGroupLabel from './SelectGroupLabel.vue';
import SelectSeparator from './SelectSeparator.vue';
import SelectScrollUpArrow from './SelectScrollUpArrow.vue';
import SelectScrollDownArrow from './SelectScrollDownArrow.vue';
import type * as T from './types';

/**
 * Groups the parts of the select, and holds its value and its form inputs.
 * Renders a `<div>` element.
 * A `<p>` cannot hold the `<div>` of the root: the HTML parser closes the paragraph at the `<div>`,
 * and the hydration fails.
 */
export const Root: typeof SelectRoot = SelectRoot;
export namespace Root {
  export type Props<Value = any, Multiple extends boolean | undefined = false> = T.SelectRootProps<
    Value,
    Multiple
  >;
  export type Emits<Value = any, Multiple extends boolean | undefined = false> = T.SelectRootEmits<
    Value,
    Multiple
  >;
  export type State = T.SelectRootState;
  export type ChangeEventReason = T.SelectRootChangeEventReason;
  export type ChangeEventDetails = T.SelectRootChangeEventDetails;
  export type OpenChangeEventReason = T.SelectRootOpenChangeEventReason;
  export type OpenChangeEventDetails = T.SelectRootOpenChangeEventDetails;
  export type HighlightEventReason = T.SelectRootHighlightEventReason;
  export type HighlightEventDetails = T.SelectRootHighlightEventDetails;
}

/**
 * A label that names the select. A click gives the focus to the trigger.
 * Renders a `<div>` element.
 * @selector `[data-disabled]` The select is disabled.
 * @selector `[data-valid]` In a `Field.Root`, the value is valid.
 * @selector `[data-invalid]` In a `Field.Root`, the value is invalid.
 * @selector `[data-touched]` In a `Field.Root`, the focus left the control one time or more.
 * @selector `[data-dirty]` In a `Field.Root`, the value differs from the first value.
 * @selector `[data-filled]` In a `Field.Root`, the select has a value.
 */
export const Label: typeof SelectLabel = SelectLabel;
export namespace Label {
  export type Props = T.SelectLabelProps;
  export type State = T.SelectLabelState;
}

/**
 * A button that opens the popup.
 * Renders a `<button>` element.
 * Without `multiple` and `readonly`, a key on the closed trigger selects the next item whose text
 * starts with the typed text, as on a native `<select>`.
 * @selector `[aria-expanded="true"]` The popup is open.
 * @selector `[data-pressed]` The popup is open.
 * @selector `[data-popup-side]` The side of the trigger that the open popup is on, or `none` while the popup covers the trigger.
 * @selector `[data-placeholder]` The select has no value.
 * @selector `:disabled` The disabled native button has no tab stop.
 * @selector `[aria-disabled="true"]` Matches disabled non-native triggers and focusable disabled native buttons. Those buttons also match `:enabled`. Use `:not(:disabled, [aria-disabled="true"])` for enabled triggers.
 * @selector `[aria-readonly="true"]` The select is read-only.
 * @selector `[aria-required="true"]` The select is required.
 * @selector `[aria-invalid="true"]` In a `Field.Root`, the value is invalid.
 * @selector `[data-valid]` In a `Field.Root`, the value is valid.
 * @selector `[data-touched]` In a `Field.Root`, the focus left the control one time or more.
 * @selector `[data-dirty]` In a `Field.Root`, the value differs from the first value.
 * @selector `[data-filled]` In a `Field.Root`, the select has a value.
 */
export const Trigger: typeof SelectTrigger = SelectTrigger;
export namespace Trigger {
  export type Props = T.SelectTriggerProps;
  export type State<Value = any> = T.SelectTriggerState<Value>;
}

/**
 * The text of the value, or the placeholder.
 * Renders a `<span>` element.
 * @selector `[data-placeholder]` The select has no value.
 */
export const Value: typeof SelectValue = SelectValue;
export namespace Value {
  export type Props = T.SelectValueProps;
  export type State<Value = any> = T.SelectValueState<Value>;
}

/**
 * An icon that shows the select opens a list.
 * Renders a `<span>` element.
 * @selector `[data-popup-open]` The popup is open.
 */
export const Icon: typeof SelectIcon = SelectIcon;
export namespace Icon {
  export type Props = T.SelectIconProps;
  export type State = T.SelectIconState;
}

/**
 * Moves its content to another place of the DOM, `<body>` by default.
 * Renders a visually hidden `<span>` in place while the moved popup is open. Its `aria-owns` names
 * the popup, so a screen reader reads the popup after its trigger.
 * From the first focus of the trigger, the first open or the first fill of the browser, it keeps
 * its content in the DOM, so the closed select has its items.
 */
export const Portal: typeof SelectPortal = SelectPortal;
export namespace Portal {
  export type Props = T.SelectPortalProps;
  export type State = T.SelectPortalState;
}

/**
 * An overlay under the popup.
 * Renders a `<div>` element.
 */
export const Backdrop: typeof SelectBackdrop = SelectBackdrop;
export namespace Backdrop {
  export type Props = T.SelectBackdropProps;
  export type State = T.SelectBackdropState;
}

/**
 * Places the popup at the trigger, or over it.
 * Renders a `<div>` element.
 * @selector `[data-side]` The side of the trigger that the popup is on: `top`, `bottom`, `left`, `right`, `inline-start` or `inline-end`. It is `none` while the popup covers the trigger.
 * @selector `[data-align]` The alignment of the popup on its side: `start`, `center` or `end`.
 * @selector `[data-anchor-hidden]` The anchor is out of view.
 * @selector `[data-instant]` An animation must not run, with the values of the popup.
 * @cssVariable `--anchor-width` The width of the anchor, in pixels.
 * @cssVariable `--anchor-height` The height of the anchor, in pixels.
 * @cssVariable `--available-width` The width that the popup can fill before it overflows the boundary, in pixels.
 * @cssVariable `--available-height` The height that the popup can fill before it overflows the boundary, in pixels.
 * @cssVariable `--transform-origin` The point that the popup grows from, for the `transform-origin` of the popup. It is at the arrow, on the edge of the anchor. With no arrow, it is at the aligned edge of the popup or at the center of the anchor. A popup over the trigger grows from the middle of the value.
 */
export const Positioner: typeof SelectPositioner = SelectPositioner;
export namespace Positioner {
  export type Props = T.SelectPositionerProps;
  export type State = T.SelectPositionerState;
}

/**
 * The container of the items.
 * Renders a `<div>` element.
 * Without `Select.List`, it is the listbox and takes the name of the trigger: its `aria-label`, else
 * `Select.Label` or `Field.Label`. Give it `aria-label` when a plain `<label for>` names the trigger.
 * @selector `[data-side]` The side of the trigger that the popup is on, or `none` while the popup covers the trigger.
 * @selector `[data-align]` The alignment of the popup on its side: `start`, `center` or `end`.
 * @selector `[data-instant]` An animation must not run. The value says why: `click` (a key on the trigger or an arrow key opened the popup, or a key picked the item that closed it) or `dismiss` (Escape or a back gesture closed it).
 */
export const Popup: typeof SelectPopup = SelectPopup;
export namespace Popup {
  export type Props = T.SelectPopupProps;
  export type State = T.SelectPopupState;
}

/**
 * An element that points to the center of the trigger.
 * Renders a `<div>` element.
 * Its place is in the padding box of its nearest positioned ancestor: the popup when the popup has a `position`, else the positioner.
 * It renders nothing while the popup covers the trigger.
 * @selector `[data-side]` The side of the trigger that the popup is on.
 * @selector `[data-align]` The alignment of the popup on its side: `start`, `center` or `end`.
 * @selector `[data-uncentered]` The arrow cannot point to the center of the anchor.
 */
export const Arrow: typeof SelectArrow = SelectArrow;
export namespace Arrow {
  export type Props = T.SelectArrowProps;
  export type State = T.SelectArrowState;
}

/**
 * The element that holds the items and scrolls.
 * Renders a `<div>` element.
 * Takes the name of the trigger: its `aria-label`, else `Select.Label` or `Field.Label`. Give it
 * `aria-label` when a plain `<label for>` names the trigger.
 */
export const List: typeof SelectList = SelectList;
export namespace List {
  export type Props = T.SelectListProps;
  export type State = T.SelectListState;
}

/**
 * An option that the user can select.
 * Renders a `<div>` element.
 * @selector `[data-highlighted]` The item has the highlight.
 * @selector `[aria-selected="true"]` The item is selected.
 * @selector `[aria-disabled="true"]` The item or the select is disabled.
 */
export const Item: typeof SelectItem = SelectItem;
export namespace Item {
  export type Props = T.SelectItemProps;
  export type State = T.SelectItemState;
}

/**
 * The text of an item, which the popup puts over the value.
 * Renders a `<div>` element.
 */
export const ItemText: typeof SelectItemText = SelectItemText;
export namespace ItemText {
  export type Props = T.SelectItemTextProps;
  export type State = T.SelectItemTextState;
}

/**
 * Groups related items.
 * Renders a `<div>` element.
 */
export const Group: typeof SelectGroup = SelectGroup;
export namespace Group {
  export type Props = T.SelectGroupProps;
  export type State = T.SelectGroupState;
}

/**
 * A label that names a group.
 * Renders a `<div>` element.
 */
export const GroupLabel: typeof SelectGroupLabel = SelectGroupLabel;
export namespace GroupLabel {
  export type Props = T.SelectGroupLabelProps;
  export type State = T.SelectGroupLabelState;
}

/**
 * Separates groups of items.
 * Renders a `<div>` element.
 * @selector `[data-orientation]` The orientation of the separator: `horizontal` or `vertical`.
 */
export const Separator: typeof SelectSeparator = SelectSeparator;
export namespace Separator {
  export type Props = T.SelectSeparatorProps;
  export type State = T.SelectSeparatorState;
}

/**
 * Scrolls the list up while the pointer moves on it.
 * Renders a `<div>` element.
 * @selector `[hidden]` The list cannot scroll up, and `keepMounted` keeps the arrow in the DOM.
 * @selector `[data-side]` The side of the trigger that the popup is on, or `none` while the popup covers the trigger.
 */
export const ScrollUpArrow: typeof SelectScrollUpArrow = SelectScrollUpArrow;
export namespace ScrollUpArrow {
  export type Props = T.SelectScrollUpArrowProps;
  export type State = T.SelectScrollUpArrowState;
}

/**
 * Scrolls the list down while the pointer moves on it.
 * Renders a `<div>` element.
 * @selector `[hidden]` The list cannot scroll down, and `keepMounted` keeps the arrow in the DOM.
 * @selector `[data-side]` The side of the trigger that the popup is on, or `none` while the popup covers the trigger.
 */
export const ScrollDownArrow: typeof SelectScrollDownArrow = SelectScrollDownArrow;
export namespace ScrollDownArrow {
  export type Props = T.SelectScrollDownArrowProps;
  export type State = T.SelectScrollDownArrowState;
}
