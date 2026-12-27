import { shallowRef } from 'vue';
import { useTimeout } from '../common/useTimeout';
import { isComposing } from '../popup/layer';
import type { List, ListItem } from './list';

/** The time in milliseconds after the last key, after which a typed string starts again. */
const TYPEAHEAD_RESET_MS = 500;

/**
 * The index of the next text that starts with the typed string, with no regard to case, or -1.
 * Each key of one string searches from the text after `start`, the text that had the highlight
 * when the string began. When no text starts with a string of one letter typed more than one time,
 * the search is for that letter, from the text after `current`.
 */
export function nextTextMatch(
  texts: readonly string[],
  typed: string,
  start: number,
  current: number,
): number {
  // The match is the same in each runtime: `toLocaleLowerCase()` follows the locale of the
  // visitor, and in Turkish it gives `ı` for `I`.
  const lower = typed.toLowerCase();
  const fits = (text: string, prefix: string) => text.toLowerCase().startsWith(prefix);
  let prefix = lower;
  let from = start;
  // One letter typed more than one time.
  const repeated = /^(.)\1+$/su.exec(lower);
  if (repeated && !texts.some((text) => fits(text, lower))) {
    prefix = repeated[1] ?? '';
    from = current;
  }
  for (let step = 1; step <= texts.length; step += 1) {
    const index = (from + step + texts.length) % texts.length;
    if (fits(texts[index] ?? '', prefix)) return index;
  }
  return -1;
}

export interface MatchOptions {
  /** A disabled item does not match. */
  skipDisabled?: boolean | undefined;
  /** The items that are not shown also match, such as those of a closed popup. */
  hidden?: boolean | undefined;
}

/**
 * The keys of one character make a string, and the string goes 500 ms after the last key. The match
 * follows `nextTextMatch`.
 */
export function useTextTypeahead<T>(options: {
  resetMs?: number | undefined;
  /** Each item with its text, in their order. An empty text does not match. */
  texts(): (readonly [T, string])[];
  /** The item that a new string starts after. */
  current(items: readonly T[]): T | null | undefined;
  onMatch(item: T, event: KeyboardEvent): void;
}) {
  const typed = shallowRef('');
  const timer = useTimeout();
  let from: T | null | undefined;
  let last: T | null | undefined;

  return {
    /** A string is in progress, so Space is a character of it. */
    get typing() {
      return typed.value !== '';
    },
    /** Returns `true` when the typeahead used the key and prevented its default. */
    onKeydown(event: KeyboardEvent) {
      const { key } = event;
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return false;
      if (isComposing(event) || !/^.$/u.test(key) || (key === ' ' && !typed.value)) {
        return false;
      }
      const texts = options.texts();
      const items = texts.map(([item]) => item);
      if (!typed.value) last = from = options.current(items);
      typed.value += key;
      timer.start(options.resetMs ?? TYPEAHEAD_RESET_MS, () => (typed.value = ''));
      event.preventDefault();
      const index = nextTextMatch(
        texts.map(([, text]) => text),
        typed.value,
        items.indexOf(from as T),
        items.indexOf(last as T),
      );
      const match = items[index];
      if (match === undefined) return true;
      last = match;
      options.onMatch(match, event);
      return true;
    },
    /** Ends the string. */
    reset() {
      timer.clear();
      typed.value = '';
    },
  };
}

/** The typeahead of a list. */
export function useTypeahead(
  list: List,
  options: MatchOptions & {
    resetMs?: number | undefined;
    /** The item that a new string starts after. The default is the highlighted item. */
    current?: (() => ListItem | null) | undefined;
    /** Acts on a match. The default highlights the item. */
    onMatch?: ((item: ListItem, event: KeyboardEvent) => void) | undefined;
  } = {},
) {
  return useTextTypeahead<ListItem>({
    resetMs: options.resetMs,
    texts: () =>
      list
        .items({ hidden: options.hidden })
        .map((item) => [item, options.skipDisabled && item.disabled ? '' : list.text(item)]),
    current: options.current ?? (() => list.highlighted),
    onMatch: options.onMatch ?? ((item, event) => list.highlight(item, 'keyboard', event)),
  });
}
