import { byDocumentOrder } from './element';

/**
 * The elements that a key asks for, in turn: the ones after `current` in the direction of the key,
 * then with `loop` the ones before it. `undefined`: the key is not of the axis. `current` can be
 * absent from `elements`, such as a focused element that becomes disabled.
 */
export function keyTargets(
  key: string,
  current: HTMLElement,
  elements: readonly HTMLElement[],
  options: {
    orientation: 'horizontal' | 'vertical' | 'both';
    rtl: boolean;
    loop: boolean;
    /** Home and End ask for the elements from the first one and from the last one. */
    ends?: boolean;
  },
): HTMLElement[] | undefined {
  const { orientation, rtl, loop, ends } = options;
  const isEnd = ends && (key === 'Home' || key === 'End');
  const isVertical = orientation !== 'horizontal' && (key === 'ArrowDown' || key === 'ArrowUp');
  const isHorizontal = orientation !== 'vertical' && (key === 'ArrowRight' || key === 'ArrowLeft');
  if (!isEnd && !isVertical && !isHorizontal) return undefined;
  const forward =
    key === 'Home' || key === 'ArrowDown' || key === (rtl ? 'ArrowLeft' : 'ArrowRight');
  const sequence = [...new Set([...elements, current])].sort(byDocumentOrder);
  if (!forward) sequence.reverse();
  if (isEnd) return sequence.filter((element) => elements.includes(element));
  const index = sequence.indexOf(current);
  return [...sequence.slice(index + 1), ...(loop ? sequence.slice(0, index) : [])];
}

/**
 * Focuses the first element that the browser does not refuse, and returns it. The browser refuses
 * an element that is disabled, inert or hidden, and the focus then does not move. A listener of the
 * developer can move the focus on at once, and the focus then stays there. Only a key calls this,
 * so the element shows a focus ring: older versions of WebKit give none at a key after a press
 * (https://bugs.webkit.org/show_bug.cgi?id=315486).
 */
export function focusFirst(elements: readonly HTMLElement[], options?: FocusOptions) {
  return elements.find((element) => {
    const root = element.getRootNode() as Document | ShadowRoot;
    let moved = false;
    const onMove = () => {
      moved = true;
    };
    root.addEventListener('focusout', onMove, true);
    element.focus({ ...options, focusVisible: true });
    root.removeEventListener('focusout', onMove, true);
    return moved || root.activeElement === element;
  });
}
