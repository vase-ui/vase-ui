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

function renderedText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  if (controls.has(element) || element.matches('[hidden], [aria-hidden="true" i], [inert]'))
    return '';
  const style = getComputedStyle(element);
  if (style.contentVisibility === 'hidden' || style.visibility !== 'visible') return '';
  // A display: contents wrapper has no box, but its children can still have one.
  if (style.display !== 'contents' && !element.checkVisibility()) return '';
  if (element.localName === 'img') return element.getAttribute('alt') ?? '';
  if (element.localName === 'br') return ' ';
  if (element.matches('details:not([open])')) {
    const summary = element.querySelector(':scope > summary');
    return summary ? ` ${renderedText(summary)} ` : '';
  }
  const text = Array.from(element.childNodes, renderedText).join('');
  return style.display === 'block' ? ` ${text} ` : text;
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
  function observe(observer: MutationObserver) {
    const el = element.value;
    filled.value = !!el && (el.childElementCount > 0 || !!el.textContent?.trim());
    if (!el) return;
    observer.observe(el, {
      childList: true,
      characterData: true,
      subtree: true,
      attributeFilter: ['hidden', 'aria-hidden', 'inert', 'alt', 'class', 'style', 'open'],
    });
  }
  function text() {
    return element.value ? renderedText(element.value).replace(/\s+/g, ' ').trim() : '';
  }
  return { filled, observe, text };
}
