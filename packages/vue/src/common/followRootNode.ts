import { isShadowRoot } from '@floating-ui/utils/dom';
import { ownerDocument } from './owner';

// Each observer of a tree gets each record, so the callers in one tree share an observer.
// The map is in the module, so each copy of the library has its own observers.
const trees = new WeakMap<Node, { observer: MutationObserver; callbacks: Set<() => void> }>();

export function isDocumentOrShadowRoot(root: Node): root is Document | ShadowRoot {
  return root.nodeType === root.DOCUMENT_NODE || isShadowRoot(root);
}

function observeTree(root: Node, callback: () => void) {
  let tree = trees.get(root);
  if (!tree) {
    const callbacks = new Set<() => void>();
    const observer = new MutationObserver(() => callbacks.forEach((run) => run()));
    observer.observe(root, { childList: true, subtree: true });
    tree = { observer, callbacks };
    trees.set(root, tree);
  }

  const { observer, callbacks } = tree;
  callbacks.add(callback);
  return () => {
    callbacks.delete(callback);
    if (callbacks.size === 0) {
      observer.disconnect();
      trees.delete(root);
    }
  };
}

/**
 * Calls `effect` with the root node of `element` at once and after each root change.
 * It runs the previous cleanup before the next effect. The returned stop runs the last cleanup.
 * In a detached tree it follows attachment to the last document or shadow root, or the owner
 * document if the element had neither. When the consumer attaches that tree in another root, it
 * gets no record.
 */
export function followRootNode(
  element: Element,
  effect: (root: Node) => (() => void) | undefined,
): () => void {
  let root = element.getRootNode();
  let attached: Node = isDocumentOrShadowRoot(root) ? root : ownerDocument(element);
  let cleanup = effect(root);
  let stops = observe();

  function observe() {
    return [...new Set([attached, root])].map((node) => observeTree(node, onChange));
  }

  function stopObservers() {
    for (const stop of stops) stop();
    stops = [];
  }

  function onChange() {
    const next = element.getRootNode();
    if (next === root) return;
    root = next;
    if (isDocumentOrShadowRoot(root)) attached = root;
    stopObservers();
    stops = observe();
    cleanup?.();
    cleanup = effect(root);
  }

  return () => {
    stopObservers();
    cleanup?.();
    cleanup = undefined;
  };
}
