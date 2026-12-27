import { watch, type Ref } from 'vue';
import type { PopoverRootContext } from '../../popover/root';
import { addEventListener } from '../addEventListener';
import { mergeCleanups } from '../mergeCleanups';
import { ownerDocument } from '../owner';
import { activeElement, contains } from '../shadowDom';
import type { PickerForPart } from './root';

/** The popover of a picker `Popup`. */
export type PickerPopover = Pick<PopoverRootContext, 'root' | 'inside'>;

/**
 * Calls `onLeave` when the focus leaves the parts of a picker: its fields, its triggers and its
 * popup, with the popups above it. The function that it returns adds a part.
 */
export function usePickerLeave(
  onLeave: (event: FocusEvent, popup: HTMLElement | null | undefined) => void,
) {
  const elements = new Set<HTMLElement>();
  let popover: PickerPopover | undefined;
  /** The browser can move the focus for the `mousedown` of a press on a part. */
  let pressed = false;
  /** A move of the focus out of the parts, while the focus can come back. */
  let left: FocusEvent | undefined;
  let lastFocusout: FocusEvent | undefined;

  const isInPart = (element: Element) => [...elements].some((part) => contains(part, element));
  const isInside = (element: Element | null) =>
    !!element &&
    (isInPart(element) ||
      !!popover?.inside(element) ||
      !!popover?.root.portalElements.includes(element));

  function settle() {
    if (!left) return;
    const doc = ownerDocument(left.target as Element);
    const active = activeElement(doc);
    // An open popup takes the focus, or its close gives it back.
    if (popover?.root.open && (!active || active === doc.body)) return;
    const event = left;
    left = undefined;
    if (!isInside(active)) onLeave(event, popover?.root.popup);
  }
  const settleLater = () => void setTimeout(settle);
  const atMouseup = (element: Element, listener: () => void) =>
    addEventListener(ownerDocument(element), 'mouseup', listener, { capture: true, once: true });

  /** The focused element left the popup. A window that loses the focus keeps its active element. */
  const leftPopup = (element: Element) =>
    contains(popover?.root.popup, element) && activeElement(ownerDocument(element)) !== element;

  function onFocusout(event: FocusEvent) {
    // A trigger can be in a field, and the event then comes to both.
    if (event === lastFocusout) return;
    lastFocusout = event;
    const from = event.target as Element;
    const to = event.relatedTarget as Element | null;
    left = undefined;
    if (to && isInside(to)) {
      // A popup above the popup sends its events to no part, and not each browser sends `focusout`
      // for a sentinel that leaves the document with the focus. So the removal of the popup or of
      // the sentinel settles the move.
      if (!isInPart(to)) left = event;
      return;
    }
    const waitForReturn = () => {
      left = event;
      settleLater();
    };
    // WebKit on macOS gives the focus to `<body>` at a press on a button
    // (test/measurements/select.test.ts). The click can then open or close the popup.
    if (pressed) atMouseup(from, waitForReturn);
    else if (!to && leftPopup(from)) waitForReturn();
    else onLeave(event, popover?.root.popup);
  }

  function onMousedown(event: MouseEvent) {
    const end = () => (pressed = false);
    pressed = true;
    // The `mouseup` of a fast press can come before the timer.
    atMouseup(event.target as Element, end);
    setTimeout(end);
  }

  return (element: HTMLElement, ofPopup?: PickerPopover) => {
    elements.add(element);
    popover = ofPopup ?? popover;
    const stop = mergeCleanups(
      // A sentinel gives the focus to a part, or to the element after the picker.
      ...[element, ...(ofPopup?.root.portalElements ?? [])].map((each) =>
        addEventListener(each, 'focusout', onFocusout as EventListener),
      ),
      addEventListener(element, 'mousedown', onMousedown, true),
    );
    return () => {
      stop();
      elements.delete(element);
      settleLater();
    };
  };
}

/** The focus in the element of the part is in the picker. */
export function useFocusInPicker(
  picker: PickerForPart<unknown>,
  element: Readonly<Ref<HTMLElement | null>>,
  popover?: PickerPopover,
) {
  watch(
    // The sentinels mount after the popup, and leave before it.
    [element, () => popover?.root.portalElements],
    ([el], _, onCleanup) => {
      if (el) onCleanup(picker.addPart(el, popover));
    },
    { flush: 'post' },
  );
}
