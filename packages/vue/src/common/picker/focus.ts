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
export function usePickerLeave(onLeave: (event: FocusEvent) => void) {
  const elements = new Set<HTMLElement>();
  let popover: PickerPopover | undefined;
  let pressed = false;
  /** A move of the focus out of the parts, while the focus can come back. */
  let left: FocusEvent | undefined;
  /** The press that made this move is not at its end. */
  let held = false;

  const isInside = (element: Element | null) =>
    !!element &&
    ([...elements].some((part) => contains(part, element)) || !!popover?.inside(element));

  function settle() {
    if (!left || held) return;
    const doc = ownerDocument(left.target as Element);
    const active = activeElement(doc);
    // An open popup takes the focus, or its close gives it back.
    if (popover?.root.open && (!active || active === doc.body)) return;
    const event = left;
    left = undefined;
    if (!isInside(active)) onLeave(event);
  }
  const settleLater = () => void setTimeout(settle);

  /** The focus moved to a sentinel of the popup, or its element left the popup. */
  function canReturn(from: Element, to: Element | null) {
    if (!popover || !contains(popover.root.popup, from)) return false;
    if (to) return popover.root.portalElements.includes(to);
    // A window that loses the focus keeps its active element.
    return activeElement(ownerDocument(from)) !== from;
  }

  function onFocusout(event: FocusEvent) {
    const from = event.target as Element;
    const to = event.relatedTarget as Element | null;
    left = undefined;
    held = false;
    if (isInside(to)) return;
    if (pressed) {
      // WebKit on macOS gives the focus to `<body>` at a press on a button
      // (test/measurements/select.test.ts). The click can then open or close the popup.
      left = event;
      held = true;
      addEventListener(ownerDocument(from), 'mouseup', onMouseup, { capture: true, once: true });
    } else if (canReturn(from, to)) {
      left = event;
      settleLater();
    } else onLeave(event);
  }

  function onMouseup() {
    held = false;
    settleLater();
  }

  function onMousedown() {
    pressed = true;
    setTimeout(() => (pressed = false));
  }

  return (element: HTMLElement, ofPopup?: PickerPopover) => {
    elements.add(element);
    popover = ofPopup ?? popover;
    const stop = mergeCleanups(
      addEventListener(element, 'focusout', onFocusout as EventListener),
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
    element,
    (el, _, onCleanup) => {
      if (el) onCleanup(picker.addPart(el, popover));
    },
    { flush: 'post' },
  );
}
