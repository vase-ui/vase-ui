import { computed, onBeforeUpdate, shallowRef, useSlots, watch, type Ref } from 'vue';
import type { ToastLabel } from './types';

/** `0` is content. An empty text, `null`, `undefined` and a Boolean are none. */
export function hasContent(label: ToastLabel | null | undefined | boolean): boolean {
  return label != null && typeof label !== 'boolean' && label !== '';
}

// Action and Close can also be inside a label slot.
const controls = new WeakSet<Element>();

export function useToastControl(element: Readonly<Ref<HTMLElement | null>>) {
  watch(
    element,
    (el, _, onCleanup) => {
      if (!el) return;
      controls.add(el);
      onCleanup(() => controls.delete(el));
    },
    { flush: 'sync' },
  );
}

const hidden = '[aria-hidden="true" i], [inert]';

function renderedText(label: HTMLElement): string {
  if (label.closest(hidden)) return '';

  // innerText includes aria-hidden text and joins adjacent inline boxes
  // (test/measurements/toast.test.ts). Split only branches that need an exception.
  const split = new Set<Element>();
  for (const child of label.querySelectorAll('*')) {
    if (!controls.has(child) && !child.matches(hidden) && child.localName !== 'img') {
      const display = getComputedStyle(child).display;
      if (display !== 'inline-block' && display !== 'inline-flex') continue;
    }
    let parent = child.parentElement;
    while (parent && !split.has(parent)) {
      split.add(parent);
      if (parent === label) break;
      parent = parent.parentElement;
    }
  }

  function read(element: Element): string {
    if (controls.has(element) || element.matches(hidden)) return '';
    // With no layout, innerText falls back to textContent. A contents wrapper has no box.
    let box = element;
    while (box.parentElement && getComputedStyle(box).display === 'contents') {
      box = box.parentElement;
    }
    if (!box.checkVisibility()) return '';
    const { visibility } = getComputedStyle(element);
    if (element.localName === 'img') {
      return visibility === 'visible' ? (element.getAttribute('alt') ?? '') : '';
    }
    if (element.localName === 'br') return ' ';
    if (!split.has(element)) return (element as HTMLElement).innerText ?? '';
    if (element.matches('details:not([open])')) {
      const summary = element.querySelector(':scope > summary');
      return summary ? read(summary) : '';
    }
    let text = '';
    for (const child of element.childNodes) {
      if (child.nodeType === Node.TEXT_NODE && visibility === 'visible')
        text += child.textContent ?? '';
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const part = child as Element;
      const value = read(part);
      if (!value) continue;
      const display = getComputedStyle(part).display;
      text += display === 'inline' || display === 'contents' ? value : ` ${value} `;
    }
    return text;
  }
  return read(label);
}

/**
 * The part has a default slot or an `element` slot. The slots of a virtual DOM component are not
 * reactive, so the part reads them again before each render.
 */
export function useHasSlot() {
  const slots = useSlots();
  const renders = shallowRef(0);
  onBeforeUpdate(() => {
    renders.value += 1;
  });
  return computed(() => {
    void renders.value;
    return !!slots.default || !!slots.element;
  });
}

// An element slot can first render empty. Read both labels before the root selects its name.
export function useLabelContent(element: Readonly<Ref<HTMLElement | null>>) {
  const filled = shallowRef(false);
  function refresh() {
    const el = element.value;
    filled.value = !!el && (el.childElementCount > 0 || !!el.textContent?.trim());
  }
  function text() {
    return element.value ? renderedText(element.value).replace(/\s+/g, ' ').trim() : '';
  }
  return { filled, refresh, text };
}
