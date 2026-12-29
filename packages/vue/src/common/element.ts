import { computed, queuePostFlushCb, shallowRef, useAttrs, useSlots } from 'vue';
// eslint-disable-next-line no-restricted-imports -- `useOwnBinding` does its work only in Vapor.
import { getCurrentInstance } from 'vue';
import type { Component, ShallowRef } from 'vue';
import { ownerWindow } from './owner';

/**
 * The props of a part that renders a tag or a component in place of its own element. The props
 * type of the part omits `as` from the attributes of its element, because motion-v adds an `as`
 * to `HTMLAttributes` of Vue.
 */
export interface AsProps {
  // The SFC compiler of Vue cannot read `keyof HTMLElementTagNameMap`, and it reads the second
  // argument of `Extract`. The runtime type of the prop then has `String`, so a tag passes the prop
  // check of an app in development.
  /**
   * A tag or a component that the part renders in place of its own element, with the same
   * attributes and content. The `element` slot wins over it.
   */
  as?: Extract<keyof HTMLElementTagNameMap, string> | Component | GenericComponent;
}

/**
 * vue-tsc types a generic SFC as a function of its props and its context. `Component` refuses that
 * function when the SFC has a required slot. At run time the SFC is a component object.
 */
type GenericComponent = (props: any, ...args: any[]) => unknown;

/**
 * The scope of the `element` slot of a part. Bind `props` on the element with `v-bind`, and give
 * `elementRef` to its `ref`.
 */
export interface ElementSlotProps<State> {
  props: Record<string, unknown>;
  elementRef: (target: unknown) => void;
  state: State;
}

/**
 * The tag of the element of the part at the render: the tag in `as`, else `defaultTag`. The server
 * then writes the attributes of that element. It is `undefined` for a component in `as` and for the
 * `element` slot, which wins over `as`: the part knows that element after the mount.
 */
export function useAsTag(as: () => unknown, defaultTag: string): () => string | undefined {
  const slots = useSlots();
  return () => {
    if (slots.element) return undefined;
    const given = as() ?? defaultTag;
    return typeof given === 'string' ? given : undefined;
  };
}

/**
 * Give the function that it returns to one binding of the element of a part to which Vue adds the
 * attributes of the developer, or to the object in its `v-bind`. When the developer removes an
 * attribute, Vapor restores the `class` and the `style` of the part, and no other attribute
 * (https://github.com/vuejs/core/pull/15642). The bindings of one element run together, and they
 * run when the developer adds or removes an attribute of the part. So this binding runs them all
 * once more after a removal.
 */
export function useOwnBinding(): <T>(value: T) => T {
  // Vapor has no instance here. The virtual DOM writes the value of the part again.
  if (getCurrentInstance()) return (value) => value;
  const attrs = useAttrs();
  let names = Reflect.ownKeys(attrs);
  let runs: ShallowRef<number> | undefined;
  return (value) => {
    // This run reads nothing, because each read costs memory for each item of a long list.
    if (!runs) {
      runs = shallowRef(0);
      return value;
    }
    const count = runs;
    const run = count.value;
    const given = Reflect.ownKeys(attrs);
    const removed = names.filter((name) => !given.includes(name));
    if (removed.length === 0) {
      names = given;
      return value;
    }
    // `names` keeps the removed names until the run after the flush. A focused element that loses its
    // `tabindex` loses the focus. The blur can change the part, and the bindings then run again before
    // Vue removes the attributes.
    queuePostFlushCb(() => {
      names = given;
      count.value = run + 1;
    });
    if (typeof value !== 'object') return value;
    // `v-bind` writes no value that it wrote before, so this run takes the removed names out.
    return Object.fromEntries(
      Object.entries(value as object).filter(([name]) => !removed.includes(name)),
    ) as typeof value;
  };
}

/**
 * The native element of a component, from the function ref `setElement`. Bind `setElement` with
 * `:ref`, because Vapor ignores `ref` in `v-bind`. `element` is the element that `setElement` got.
 * For a component, it is the `element` that the component exposes, else its root element `$el`,
 * which a Vapor component does not have. It is `null` on a server, before the mount and after the
 * unmount. A part uses it, and a component of yours that exposes `element` can be the element of a
 * part.
 */
export function useElement<T extends Element>() {
  const target = shallowRef<unknown>(null);
  const element = computed(() => {
    const value = target.value as Element | { element?: unknown; $el?: unknown } | null;
    if (!value || isElement(value)) return value as T | null;
    // A component that exposes `element` gives it, also while it is `null`: its root element can
    // be a wrapper.
    const given = 'element' in value ? value.element : value.$el;
    return (isElement(given) ? given : null) as T | null;
  });
  function setElement(value: unknown) {
    target.value = value;
  }
  return { element, setElement };
}

// An element of another window, such as server HTML that hydrates in an `<iframe>`, has the
// classes of that window.
export function isElement(value: unknown): value is Element {
  return value != null && (value as Partial<Node>).nodeType === 1;
}

/** Whether the text of `element` runs from right to left. */
export function isRtl(element: Element) {
  return ownerWindow(element).getComputedStyle(element).direction === 'rtl';
}

/** Compares two nodes by their order in the document, for `sort`. */
export function byDocumentOrder(a: Node, b: Node) {
  return a.compareDocumentPosition(b) & a.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

/**
 * The entries in the order of the document of their elements. One walk of the elements in `root`
 * gives the order. A sort with `byDocumentOrder` costs more for a long list: Chromium compares two
 * siblings with a walk of their siblings. When an element is not in `root`, the sort gives the order.
 */
export function inDocumentOrder<T>(
  entries: readonly T[],
  elementOf: (entry: T) => Element,
  root: Element | null,
): T[] {
  if (root && entries.length > 1) {
    const byElement = new Map(entries.map((entry) => [elementOf(entry), entry]));
    const ordered: T[] = [];
    for (const element of root.getElementsByTagName('*')) {
      const entry = byElement.get(element);
      if (entry !== undefined) ordered.push(entry);
    }
    if (ordered.length === entries.length) return ordered;
  }
  return [...entries].sort((a, b) => byDocumentOrder(elementOf(a), elementOf(b)));
}

/**
 * The first of `entries` whose element CSS shows in `root`, else the first one. In a `root` that CSS
 * hides, such as a group in a closed popup, it is the one that shows when `root` shows.
 */
export function firstShown<T>(
  entries: readonly T[],
  elementOf: (entry: T) => Element,
  root: Element | null,
): T | undefined {
  return entries.find((entry) => !isHiddenIn(elementOf(entry), root)) ?? entries[0];
}

/**
 * Whether CSS hides `element` in `root`. Only the styles from `element` up to `root` count, so a
 * `root` that CSS hides hides no element.
 */
function isHiddenIn(element: Element, root: Element | null) {
  const styleOf = (node: Element) => ownerWindow(node).getComputedStyle(node);
  // An element inherits `visibility`, and not `display`.
  if (styleOf(element).visibility !== 'visible' && root && styleOf(root).visibility === 'visible') {
    return true;
  }
  for (let node: Element | null = element; node && node !== root; node = node.parentElement) {
    if (styleOf(node).display === 'none') return true;
  }
  return false;
}
