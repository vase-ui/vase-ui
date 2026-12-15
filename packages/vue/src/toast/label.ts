import { computed, onBeforeUpdate, shallowRef, useSlots, watch, type Ref } from 'vue';
import { closest } from '../common/shadowDom';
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
const excluded = 'metadata, desc, progress, meter, canvas, object, video, audio, select';

function imageName(element: Element) {
  const tree = element.getRootNode() as Document | ShadowRoot;
  const referenced = element
    .getAttribute('aria-labelledby')
    ?.trim()
    .split(/\s+/)
    .map((id) => tree.getElementById(id)?.textContent)
    .join(' ')
    .trim();
  return (
    referenced ||
    element.getAttribute('aria-label')?.trim() ||
    element.getAttribute('alt') ||
    element.getAttribute('title') ||
    element.querySelector(':scope > title')?.textContent ||
    ''
  );
}

function renderedText(label: HTMLElement): string {
  if (closest(label, hidden)) return '';
  let box = label;
  while (box.parentElement && getComputedStyle(box).display === 'contents') box = box.parentElement;
  if (!box.checkVisibility()) return '';

  // innerText includes aria-hidden text and joins adjacent inline boxes (test/measurements/toast.test.ts).
  function read(element: Element): string | null {
    if (controls.has(element) || element.matches(hidden) || element.matches(excluded)) return '';
    const { display, visibility, contentVisibility } = getComputedStyle(element);
    const inline = display === 'inline' || display === 'contents';
    if (display === 'none' || (!inline && contentVisibility === 'hidden')) return '';
    const visible = visibility === 'visible';
    const tag = element.localName;
    if (tag === 'br') return visible ? ' ' : '';
    if (tag === 'img' || tag === 'svg' || element.matches('[role="img" i]')) {
      if (visible && !element.matches('[role="none" i], [role="presentation" i]')) {
        const name = imageName(element);
        if (name) return ` ${name} `;
      }
      if (tag === 'img') return '';
    } else {
      const named = element.getAttribute('aria-label')?.trim();
      if (visible && named) return ` ${named} `;
    }
    if (element.matches('details:not([open])')) {
      const summary = element.querySelector<HTMLElement>(':scope > summary');
      return summary ? ` ${read(summary) ?? summary.innerText} ` : '';
    }

    const svg = tag === 'svg' || tag === 'text';
    let split = !visible || !('innerText' in element);
    let text = '';
    for (const child of element.childNodes) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const part = child as HTMLElement;
        const value = read(part);
        if (value !== null) split = true;
        text += value ?? part.innerText;
      } else if (child.nodeType === Node.TEXT_NODE && visible) {
        text += child.textContent ?? '';
      }
    }
    if (!split && inline) return null;
    if (!split) text = (element as HTMLElement).innerText;
    return !text || (inline && !svg) ? text : ` ${text} `;
  }

  return (read(label) ?? label.innerText).replace(/\s+/g, ' ').trim();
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

export const labelMutations = {
  subtree: true,
  attributes: true,
  childList: true,
  characterData: true,
};

// An element slot can first render empty. Read both labels before the root selects its name.
export function useLabelContent(element: Readonly<Ref<HTMLElement | null>>) {
  const filled = shallowRef(false);
  function refresh(observer: MutationObserver, root: HTMLElement) {
    const el = element.value;
    if (el && !root.contains(el)) observer.observe(el, labelMutations);
    filled.value = !!el && (el.childElementCount > 0 || !!el.textContent?.trim());
  }
  function text() {
    return element.value ? renderedText(element.value) : '';
  }
  return { filled, refresh, text };
}
