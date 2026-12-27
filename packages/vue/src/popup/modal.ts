import { computed, effectScope, watch, type EffectScope } from 'vue';
import { isShadowRoot } from '@floating-ui/utils/dom';
import {
  LIVE,
  layerElements,
  openLayers,
  toastElements,
  toastPortalMoved,
  useLayer,
  type GivenLayerRules,
  type Layer,
  type LayerRules,
} from './layer';
import type { PopupRoot } from './root';
import { useScrollLock } from './useScrollLock';

/**
 * The layer of a root that can write `inert` or `aria-hidden` on the rest of the page, such as a
 * dialog. It also stops the scroll of the page. The families that never hide the page do not
 * import this module, so their bundles do not have its code.
 */
export function useModalLayer(root: PopupRoot, rules: () => GivenLayerRules): Layer {
  const layer = useLayer(root, rules, startHide);
  useScrollLock(
    () => root.open && layer.rules.lockScroll,
    () => root.activeTrigger,
  );
  return layer;
}

// The top layer that asks for it writes `inert` or `aria-hidden` on each sibling of the path from
// each element inside it to `<body>`.
// One watcher of the stack writes the attributes, from the first open of a modal layer to the close
// of the last layer.
let hideScope: EffectScope | undefined;
const written = new Map<Element, 'inert' | 'aria-hidden'>();
// The layer of each marked element of a layer below. A part of a closed root, and a popup part that
// unmounts, writes `inert` itself for its leave, so the layer leaves that attribute there.
const layersOfMarks = new WeakMap<Element, Layer>();

function startHide() {
  if (hideScope) return;
  hideScope = effectScope(true);
  hideScope.run(() => {
    const paths = computed(
      // A new object for each change of the stack, so that the last close also stops the watcher.
      () => {
        const layers = openLayers();
        const index = layers.findLastIndex((layer) => layer.rules.hide);
        const top = layers[index];
        if (!top) return { hide: false as const, whole: [], around: [] };
        const { root } = top;
        return {
          hide: top.rules.hide,
          whole: [
            root.popup,
            ...[...toastElements].filter(
              (element) => element.ownerDocument === root.popup?.ownerDocument,
            ),
            top.rules.triggerInUse ? root.activeTrigger : null,
            ...layers.slice(index + 1).flatMap(layerElements),
          ],
          around: [...root.parts, ...root.portalElements],
        };
      },
    );
    watch(paths, writeHide, { flush: 'post', immediate: true });
    // The destination must admit focus and expose text before the provider reads the labels.
    watch(toastPortalMoved, () => writeHide(paths.value), { flush: 'sync' });
  });
}

/**
 * `whole` stays in use with all its content. `around` stays in use, but its other content is
 * outside the popup and does not, as for a native modal `<dialog>`.
 */
function writeHide(next: {
  hide: LayerRules['hide'];
  whole: (Element | null)[];
  around: (Element | null)[];
}) {
  const wanted = new Map<Element, 'inert' | 'aria-hidden'>();
  if (next.hide) {
    const connected = (element: Element | null): element is Element => !!element?.isConnected;
    const documents = new Set(
      [...next.whole, ...next.around].flatMap((each) => each?.ownerDocument ?? []),
    );
    const announcers = [...documents].flatMap((doc) => [...doc.querySelectorAll(LIVE)]);
    const whole = new Set([...next.whole, ...announcers].filter(connected));
    const kept = new Set(
      [...whole, ...next.around.filter(connected)].flatMap((element) => pathToBody(element, whole)),
    );
    for (const node of kept) {
      for (const sibling of node.parentNode?.children ?? []) {
        if (!kept.has(sibling)) wanted.set(sibling, next.hide);
      }
    }
  }
  for (const [element, attribute] of written) {
    if (wanted.get(element) === attribute) continue;
    const owner = layersOfMarks.get(element);
    const leaves = owner && !(owner.root.open && layerElements(owner).includes(element));
    if (attribute !== 'inert' || !leaves) element.removeAttribute(attribute);
    written.delete(element);
    layersOfMarks.delete(element);
  }
  const layers = openLayers();
  for (const [element, attribute] of wanted) {
    if (written.has(element) || element.hasAttribute(attribute)) continue;
    element.setAttribute(attribute, attribute === 'inert' ? '' : 'true');
    written.set(element, attribute);
    const owner = layers.find((layer) => layerElements(layer).includes(element));
    if (owner) layersOfMarks.set(element, owner);
  }
  if (layers.length === 0) {
    hideScope?.stop();
    hideScope = undefined;
  }
}

/**
 * An element inside `whole` has an empty path, so that a live region in a popup does not hide its
 * siblings.
 */
function pathToBody(element: Element, whole: ReadonlySet<Node>): Node[] {
  const path: Node[] = [];
  const body = element.ownerDocument.body;
  for (
    let node: Node | null = element;
    node && node !== body;
    node = node.parentNode && isShadowRoot(node.parentNode) ? node.parentNode.host : node.parentNode
  ) {
    if (node !== element && whole.has(node)) return [];
    path.push(node);
  }
  return path;
}
