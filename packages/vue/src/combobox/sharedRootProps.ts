import type { Group } from '../common/resolveValueLabel';
import type { FilterItemToString } from './filter';
import type { ComboboxItemCollection } from './items';

/** The items of the `items` prop: a list, a list of groups, or a collection of `createItems()`. */
export type ComboboxItems<Item, Value> =
  readonly Item[] | readonly Group<Item>[] | ComboboxItemCollection<Item, Value>;

/** The props of the roots of Combobox and Autocomplete. */
export interface ComboboxSharedRootProps<Item> {
  /**
   * The data of the items. With `items`, the root filters the data, and the `item` slot of
   * `List` renders each item that the filter keeps.
   */
  items?: ComboboxItems<Item, any> | undefined;
  /** The items to show, in place of the result of `filter`. Keep the form of `items`. */
  filteredItems?: readonly Item[] | readonly Group<Item>[] | undefined;
  /**
   * Keeps an item for the query, the text with no space at the ends. `null` keeps each item. The
   * default is `contains` of `useFilter`.
   */
  filter?:
    ((item: Item, query: string, itemToString?: FilterItemToString) => boolean) | null | undefined;
  /**
   * The largest number of items to show. -1 shows each item.
   * @default -1
   */
  limit?: number | undefined;
  /** The locale of the default filter. Else the nearest `LocaleProvider`, else `'en-US'`. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * Arrow keys move in the rows and columns of `Row` parts.
   * @default false
   */
  grid?: boolean | undefined;
  /**
   * The developer renders a window of the items. The arrow keys count on the filtered items, and
   * the list sets no scroll position. In a `grid`, the mounted `Row` with the most items gives the
   * number of columns.
   * @default false
   */
  virtualized?: boolean | undefined;
  /**
   * The list is in place, with no popup. The input is the control and has `aria-expanded`.
   * @default false
   */
  inline?: boolean | undefined;
  /**
   * The open popup locks the scroll of the page and blocks the pointer outside it.
   * @default false
   */
  modal?: boolean | undefined;
  /**
   * A move of the pointer highlights its item.
   * @default true
   */
  highlightItemOnHover?: boolean | undefined;
  /**
   * The arrow keys go from the last item to the input and to the first item.
   * @default true
   */
  loopFocus?: boolean | undefined;
  /** The popup is open. `v-model:open` binds it. */
  open?: boolean | undefined;
  /**
   * The popup is open at the mount of an uncontrolled root.
   * @default false
   */
  defaultOpen?: boolean | undefined;
  /** The name of the value in the form data. */
  name?: string | undefined;
  /** The `id` of the form of the value. */
  form?: string | undefined;
  /**
   * The form needs a value.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * The user cannot change the value, and the form gets no value.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * The user can browse the items, and cannot change the value.
   * @default false
   */
  readonly?: boolean | undefined;
}
