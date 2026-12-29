import { computed, onBeforeUpdate, shallowRef, useSlots, watch, type Ref } from 'vue';
import { isHTMLElement } from '@floating-ui/utils/dom';
import { checkVisibility } from '../common/checkVisibility';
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

const hidden = '[aria-hidden="true" i], [inert], title[hidden]';
const excluded = 'metadata, desc, progress, meter, canvas, object, video, audio, select';

function imageName(element: Element, referenced: boolean, visited: Set<Element>) {
  const tree = element.getRootNode() as Document | ShadowRoot;
  // A reference can point back to the image or to an ancestor.
  const ids = !referenced && element.getAttribute('aria-labelledby')?.trim();
  if (ids) {
    const labels = ids.split(/\s+/).map((id) => tree.getElementById(id));
    const included = labels.some((label) => label && label !== element && visited.has(label));
    const name = labels
      .map((label) => (label ? readRun(label, visited, label) : ''))
      .join(' ')
      .trim();
    if (name || included) return name;
  }
  const label = element.getAttribute('aria-label')?.trim();
  if (label) return label;
  const alt = element.getAttribute('alt');
  if (alt !== null) return alt;
  const tooltip = element.getAttribute('title');
  if (tooltip) return tooltip;
  const title = element.querySelector<SVGTitleElement>(':scope > title');
  // WebKit gives SVG titles display: none even when they name the image.
  if (!title || title.matches(hidden) || title.style.display === 'none') return undefined;
  if (getComputedStyle(title).visibility !== 'visible') return undefined;
  return title.textContent || undefined;
}

function readRun(label: Element, visited: Set<Element>, reference?: Element): string {
  let split = false;
  let offset = 0;
  const boxes: { box: HTMLElement; before: number }[] = [];

  function replace(text = '') {
    split = true;
    return text;
  }

  function read(element: Element): string {
    if (!element.id) return content(element);
    if (visited.has(element)) return replace();
    visited.add(element);
    const text = content(element);
    if (!text.trim()) visited.delete(element);
    return text;
  }

  function content(element: Element): string {
    const direct = element === reference;
    if (controls.has(element) || element.matches(excluded) || (!direct && element.matches(hidden)))
      return replace();
    const { display, visibility, contentVisibility } = getComputedStyle(element);
    const inline = display === 'inline' || display === 'contents';
    if (!direct && (display === 'none' || (!inline && contentVisibility === 'hidden')))
      return replace();
    const visible = direct || visibility === 'visible';
    const tag = element.localName;
    if (tag === 'br') return visible ? ' ' : replace();
    if (tag === 'img' || tag === 'svg' || element.matches('[role="img" i]')) {
      if (visible && !element.matches('[role="none" i], [role="presentation" i]')) {
        const name = imageName(element, !!reference, visited);
        if (name != null) return replace(name ? ` ${name} ` : '');
      }
      if (tag === 'img') return replace();
    } else {
      const named = element.getAttribute('aria-label')?.trim();
      if (visible && named) return replace(` ${named} `);
    }
    if (element.matches('details:not([open])')) {
      const summary = element.querySelector(':scope > summary');
      return replace(summary ? ` ${readRun(summary, visited, reference)} ` : '');
    }

    const svg = tag === 'svg' || tag === 'text';
    if (!visible || svg || (direct && !checkVisibility(element, { visibilityProperty: true }))) {
      split = true;
    }
    if (element !== label && display.startsWith('inline-') && isHTMLElement(element)) {
      boxes.push({ box: element, before: offset });
    }
    let text = '';
    for (const child of element.childNodes) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        text += visible ? read(child as Element) : readRun(child as Element, visited, reference);
      } else if (child.nodeType === Node.TEXT_NODE && visible) {
        const value = child.textContent ?? '';
        text += value;
        offset += value.replace(/\s/g, '').length;
      }
    }
    return !text || (inline && !svg) ? text : ` ${text} `;
  }

  // innerText includes aria-hidden text and joins adjacent inline boxes (test/measurements/toast.test.ts).
  const source = read(label);
  if (split) return source;
  // An SVG element has no `innerText`, and jsdom has none.
  let { innerText: text } = label as Partial<HTMLElement>;
  if (text === undefined) return source;
  let start = 0;
  let seen = 0;
  for (const { box, before } of boxes) {
    // The same word can precede the box. Ignore spaces that the browser collapses or adds.
    while (seen < before && start < text.length) {
      if (/\S/.test(text.charAt(start))) seen += 1;
      start += 1;
    }
    const value = box.innerText.trim();
    if (!value) continue;
    const index = text.indexOf(value, start);
    if (index === -1) continue;
    text = `${text.slice(0, index)} ${value} ${text.slice(index + value.length)}`;
  }
  return text;
}

function renderedText(label: HTMLElement): string {
  if (closest(label, hidden)) return '';
  let box = label;
  while (box.parentElement && getComputedStyle(box).display === 'contents') box = box.parentElement;
  if (!checkVisibility(box)) return '';
  return readRun(label, new Set()).replace(/\s+/g, ' ').trim();
}

/**
 * The slot that the developer gives to the part: `element` before `default`. The slots of a virtual
 * DOM component are not reactive, so the part reads them again before each render.
 *
 * `Toast.Root` reads the state of its labels here and not in their slots. A Vapor part in a virtual
 * DOM app can get new slots at each render of the root, and the root would render for them again.
 */
export function useGivenSlot() {
  const slots = useSlots();
  const renders = shallowRef(0);
  onBeforeUpdate(() => {
    renders.value += 1;
  });
  return computed(() => {
    void renders.value;
    return slots.element ? 'element' : slots.default ? 'default' : null;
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
