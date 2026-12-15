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

// Read text in DOM order. innerText includes aria-hidden content and joins separate inline boxes.
function renderedText(label: HTMLElement): string {
  if (closest(label, hidden)) return '';
  let box = label;
  while (box.parentElement && getComputedStyle(box).display === 'contents') box = box.parentElement;
  if (!box.checkVisibility() || getComputedStyle(box).contentVisibility === 'hidden') return '';

  function read(element: Element, preceding = ''): string {
    if (controls.has(element) || element.matches(hidden)) return '';
    const { display, visibility, contentVisibility, textTransform } = getComputedStyle(element);
    if (display === 'none' || (display !== 'contents' && contentVisibility === 'hidden')) return '';
    const visible = visibility === 'visible';
    const tag = element.localName;
    if (tag === 'br') return visible ? ' ' : '';
    const named = element.getAttribute('aria-label')?.trim();
    if (visible && named) return ` ${named} `;
    if (tag === 'img') {
      if (!visible || element.matches('[role="none"], [role="presentation"]')) return '';
      const alt = element.getAttribute('alt');
      const title = element.getAttribute('title');
      if (alt === '' && !title) return '';
      return ` ${alt ?? title ?? ''} `;
    }
    if (tag === 'svg' && visible) {
      const title = element.querySelector(':scope > title')?.textContent;
      if (title) return ` ${title} `;
    }
    if (element.matches('details:not([open])')) {
      const summary = element.querySelector(':scope > summary');
      return summary ? ` ${read(summary)} ` : '';
    }

    const inline = display === 'inline' && tag !== 'svg' && tag !== 'text';
    let text = '';
    for (const child of element.childNodes) {
      const before = text || (inline ? preceding : '');
      if (child.nodeType === Node.ELEMENT_NODE) {
        text += read(child as Element, before);
      } else if (child.nodeType === Node.TEXT_NODE && visible) {
        const value = child.textContent ?? '';
        if (textTransform === 'none') {
          text += value;
          continue;
        }
        // Only pass a valid language subtag to locale-sensitive case conversion.
        const lang =
          closest(element, '[lang]')
            ?.getAttribute('lang')
            ?.match(/^[a-z]{2,3}(?=-|$)/i)?.[0] ?? 'und';
        if (textTransform === 'uppercase') text += value.toLocaleUpperCase(lang);
        else if (textTransform === 'lowercase') text += value.toLocaleLowerCase(lang);
        else if (textTransform === 'capitalize') {
          // An inline element can start in the middle of a word.
          const prefix = before.slice(-1) || ' ';
          text += (prefix + value)
            .replace(/[^\p{L}\p{M}\p{N}'’]\p{L}/gu, (letter) => letter.toLocaleUpperCase(lang))
            .slice(1);
        } else text += value;
      }
    }
    return !text || inline ? text : ` ${text} `;
  }

  return read(label).replace(/\s+/g, ' ').trim();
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
