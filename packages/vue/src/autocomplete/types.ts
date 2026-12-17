import type { HTMLAttributes } from 'vue';
import type { AsProps } from '../common/element';
import type {
  ComboboxInputGroupState,
  ComboboxItemState,
  ComboboxRootChangeEventDetails,
  ComboboxRootHighlightEventDetails as AutocompleteRootHighlightEventDetails,
  ComboboxRootOpenChangeEventDetails as AutocompleteRootOpenChangeEventDetails,
  ComboboxSharedRootProps,
  ComboboxTriggerState,
} from '../combobox/types';

export type {
  Align,
  Anchor,
  Boundary,
  CollisionAvoidance,
  ComboboxArrowProps as AutocompleteArrowProps,
  ComboboxArrowState as AutocompleteArrowState,
  ComboboxBackdropProps as AutocompleteBackdropProps,
  ComboboxBackdropState as AutocompleteBackdropState,
  ComboboxClearProps as AutocompleteClearProps,
  ComboboxClearState as AutocompleteClearState,
  ComboboxEmptyProps as AutocompleteEmptyProps,
  ComboboxEmptyState as AutocompleteEmptyState,
  ComboboxGroupLabelProps as AutocompleteGroupLabelProps,
  ComboboxGroupLabelState as AutocompleteGroupLabelState,
  ComboboxGroupProps as AutocompleteGroupProps,
  ComboboxGroupState as AutocompleteGroupState,
  ComboboxIconProps as AutocompleteIconProps,
  ComboboxIconState as AutocompleteIconState,
  ComboboxInputGroupProps as AutocompleteInputGroupProps,
  ComboboxInputProps as AutocompleteInputProps,
  ComboboxInputState as AutocompleteInputState,
  ComboboxItemProps as AutocompleteItemProps,
  ComboboxListProps as AutocompleteListProps,
  ComboboxListState as AutocompleteListState,
  ComboboxPopupProps as AutocompletePopupProps,
  ComboboxPopupState as AutocompletePopupState,
  ComboboxPortalProps as AutocompletePortalProps,
  ComboboxPortalState as AutocompletePortalState,
  ComboboxPositionerProps as AutocompletePositionerProps,
  ComboboxPositionerState as AutocompletePositionerState,
  ComboboxRootHighlightEventDetails as AutocompleteRootHighlightEventDetails,
  ComboboxRootHighlightEventReason as AutocompleteRootHighlightEventReason,
  ComboboxRootOpenChangeEventDetails as AutocompleteRootOpenChangeEventDetails,
  ComboboxRowProps as AutocompleteRowProps,
  ComboboxRowState as AutocompleteRowState,
  ComboboxSeparatorProps as AutocompleteSeparatorProps,
  ComboboxSeparatorState as AutocompleteSeparatorState,
  ComboboxStatusProps as AutocompleteStatusProps,
  ComboboxStatusState as AutocompleteStatusState,
  ComboboxTriggerProps as AutocompleteTriggerProps,
  FocusTarget,
  InteractionType,
  OffsetFunction,
  Side,
  VirtualElement,
} from '../combobox/types';
export type { Filter as AutocompleteFilter } from '../common/filter';
export type { AutocompleteFilterOptions } from '../combobox/filter';

export type AutocompleteRootChangeEventReason = Exclude<
  ComboboxRootChangeEventDetails['reason'],
  'chip-remove-press'
>;

export interface AutocompleteRootChangeEventDetails extends ComboboxRootChangeEventDetails {
  reason: AutocompleteRootChangeEventReason;
}

export interface AutocompleteRootProps<Item = unknown>
  extends ComboboxSharedRootProps<Item>, AsProps, /* @vue-ignore */ Omit<HTMLAttributes, 'as'> {
  /** The text of the input. `v-model` binds it. An inline completion in the input is not in it. */
  modelValue?: string | undefined;
  /** The text of an uncontrolled root, at the mount and at a native reset of the form. */
  defaultValue?: string | undefined;
  /**
   * How the input completes the text:
   * - `'list'`: the list filters by the text.
   * - `'both'`: the list filters, and a key highlight shows the text of its item in the input.
   * - `'inline'`: the list does not filter, and a key highlight shows the text of its item.
   * - `'none'`: the list does not filter, and the input shows only the typed text.
   * @default 'list'
   */
  mode?: 'list' | 'both' | 'inline' | 'none' | undefined;
  /**
   * The first item gets the highlight after each typed text that is not empty. With `'always'`,
   * the first item gets the highlight at each open, after each typed text and when the highlighted
   * item goes. It also gets it when the pointer leaves the highlighted item with no
   * `keepHighlight`. A moved highlight stays on its item while an item with its value stays. In a
   * list of groups, the group must also keep its element, and the `v-for` of the group must key the
   * item by its value. A group keeps its element while each of its fields with a primitive value,
   * such as `value`, keeps that value. A group with no such field keeps its element only while its
   * object stays. In a `virtualized` list, the first item gets the highlight only at the open and
   * after a typed text.
   * @default false
   */
  autoHighlight?: boolean | 'always' | undefined;
  /**
   * A pointer that leaves the list keeps the highlight.
   * @default false
   */
  keepHighlight?: boolean | undefined;
  /**
   * A press on an item submits the form of the root.
   * @default false
   */
  submitOnItemClick?: boolean | undefined;
  /**
   * A press on the input opens the popup.
   * @default false
   */
  openOnInputClick?: boolean | undefined;
  /** The text of an item in the input. An object with `value` and `label` gives its `value`. */
  itemToStringValue?: ((item: Item) => string) | undefined;
}

export interface AutocompleteRootEmits<Item = unknown> {
  /**
   * The text changes. `details.cancel()` keeps the text as it was. An action that gives the text
   * that the root has, such as a press of the item with that text, sends no event.
   */
  valueChange: [value: string, details: AutocompleteRootChangeEventDetails];
  /** Comes after `valueChange`, unless a listener cancels the change. `v-model` uses it. */
  'update:modelValue': [value: string];
  /** The popup opens or closes. `details.cancel()` keeps it as it was. */
  openChange: [open: boolean, details: AutocompleteRootOpenChangeEventDetails];
  /** Comes after `openChange`, unless a listener cancels the change. `v-model:open` uses it. */
  'update:open': [open: boolean];
  /** An item gets the highlight, or no item has it (`undefined`, with the index -1). */
  itemHighlighted: [value: Item | undefined, details: AutocompleteRootHighlightEventDetails];
}

export interface AutocompleteRootState {}

export interface AutocompleteValueProps {}

export interface AutocompleteValueState {}

export type AutocompleteTriggerState = Omit<ComboboxTriggerState, 'placeholder'>;

export type AutocompleteInputGroupState = Omit<ComboboxInputGroupState, 'placeholder'>;

export type AutocompleteItemState = Omit<ComboboxItemState, 'selected'>;
