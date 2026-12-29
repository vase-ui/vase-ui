import { isRichLabel, type RichLabel } from './label';
import { serializeValue } from './serializeValue';
import { sameIdentity } from './values';

export type ItemLabel = string | number | null | undefined | RichLabel;

type ItemRecord = Record<string, ItemLabel>;
type ItemsInput = ItemRecord | readonly LabeledItem[] | readonly Group[] | undefined;

interface LabeledItem {
  value: any;
  label: ItemLabel;
}

export interface Group<Item = any> {
  [key: string]: unknown;
  items: readonly Item[];
}

function isGroup(item: any): item is Group {
  return typeof item === 'object' && item != null && Array.isArray(item.items);
}

export function isGroupedItems(
  items: readonly (any | Group)[] | undefined,
): items is readonly Group[] {
  // A group must carry an actual `items` array: key presence alone would misclassify an item
  // with an unrelated or optional `items` field.
  return isGroup(items?.[0]);
}

export function flattenLeafItems<Item>(
  items: readonly Item[] | readonly Group<Item>[],
): readonly Item[] {
  return isGroupedItems(items) ? items.flatMap((group) => group.items) : items;
}

/** Reads no group after the first item with the value. */
function findItem(items: readonly LabeledItem[] | readonly Group<LabeledItem>[], value: unknown) {
  const groups = isGroupedItems(items) ? items : [{ items }];
  for (const group of groups) {
    const match = group.items.find((item) => item && sameIdentity(item.value, value));
    if (match) return match;
  }
  return undefined;
}

/**
 * Checks if the items array contains an item with a null value that has a non-null label.
 */
export function hasNullItemLabel(items: ItemsInput): boolean {
  if (!Array.isArray(items)) {
    return items != null && 'null' in items;
  }

  const arrayItems = items as readonly LabeledItem[] | readonly Group[];

  if (isGroupedItems(arrayItems)) {
    for (const group of arrayItems) {
      for (const item of group.items) {
        if (item && item.value == null && item.label != null) {
          return true;
        }
      }
    }
    return false;
  }

  for (const item of arrayItems) {
    if (item && item.value == null && item.label != null) {
      return true;
    }
  }

  return false;
}

export function stringifyAsLabel(item: any, itemToStringLabel?: (item: any) => string) {
  if (itemToStringLabel && item != null) {
    return itemToStringLabel(item) ?? '';
  }
  if (item && typeof item === 'object') {
    if ('label' in item && item.label != null && !isRichLabel(item.label)) {
      return String(item.label);
    }
    if ('value' in item) {
      return String(item.value);
    }
  }
  return serializeValue(item);
}

export function stringifyAsValue(item: any, itemToStringValue?: (item: any) => string) {
  if (itemToStringValue && item != null) {
    return itemToStringValue(item) ?? '';
  }
  if (item && typeof item === 'object' && 'value' in item && 'label' in item) {
    return serializeValue(item.value);
  }
  return serializeValue(item);
}

export function resolveSelectedLabel(
  value: any,
  items: ItemsInput,
  itemToStringLabel?: (item: any) => string,
): NonNullable<ItemLabel> {
  function fallback() {
    return stringifyAsLabel(value, itemToStringLabel);
  }

  if (itemToStringLabel && value != null) {
    return itemToStringLabel(value);
  }

  // Custom object with explicit label takes precedence
  if (value && typeof value === 'object' && 'label' in value && value.label != null) {
    return value.label;
  }

  // Items provided as plain record map
  if (items && !Array.isArray(items)) {
    // Vue tracks `in` on a reactive record and does not track `Object.hasOwn`, which keeps out an
    // inherited key such as `constructor`.
    const label = value in items && Object.hasOwn(items, value) ? (items as any)[value] : undefined;
    return label ?? fallback();
  }

  // Items provided as array (flat or grouped)
  if (Array.isArray(items)) {
    const arrayItems = items as readonly LabeledItem[] | readonly Group<LabeledItem>[];

    if (value == null || typeof value !== 'object') {
      const match = findItem(arrayItems, value);
      if (match?.label != null) {
        return match.label;
      }
      return fallback();
    }

    // Object without explicit label: try matching by its `value` property
    if ('value' in value) {
      const match = findItem(arrayItems, value.value);
      if (match?.label != null) {
        return match.label;
      }
    }
  }

  return fallback();
}

export function resolveMultipleLabels(
  values: any[],
  items: ItemsInput,
  itemToStringLabel?: (item: any) => string,
): NonNullable<ItemLabel>[] {
  return values.flatMap((value, index) => {
    const label = resolveSelectedLabel(value, items, itemToStringLabel);
    return index > 0 ? [', ', label] : [label];
  });
}
