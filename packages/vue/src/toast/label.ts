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
  if (controls.has(element) || element.matches('[hidden], [aria-hidden="true"], [inert]'))
    return '';
  const style = getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') return '';
  if (element.localName === 'img') return element.getAttribute('alt') ?? '';
  if (element.localName === 'br') return ' ';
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

/**
 * The element is in the document and has text or an element child. A part does not know the content
 * of an element of its `element` slot before the render, and a component in the slot can change that
 * content with no render of the part.
 */
export function useLabelContent(element: Readonly<Ref<HTMLElement | null>>) {
  const filled = shallowRef(false);
  const revision = shallowRef(0);
  watch(
    element,
    (el, _, onCleanup) => {
      const read = () => {
        filled.value = !!el && (el.childElementCount > 0 || !!el.textContent?.trim());
      };
      read();
      if (!el) return;
      const observer = new MutationObserver(() => {
        read();
        revision.value += 1;
      });
      observer.observe(el, {
        childList: true,
        characterData: true,
        subtree: true,
        attributeFilter: ['hidden', 'aria-hidden', 'inert', 'alt', 'class', 'style'],
      });
      onCleanup(() => observer.disconnect());
    },
    { immediate: true, flush: 'post' },
  );
  // A manager write can reach the post-render watcher before the observer runs.
  function text() {
    void revision.value;
    return element.value ? renderedText(element.value).replace(/\s+/g, ' ').trim() : '';
  }
  return { filled, text };
}
