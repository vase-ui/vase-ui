import { watch } from 'vue';
import { useTimeout } from '../common/useTimeout';
import type { PopupRoot } from '../popup/root';

interface OpenEdge {
  readonly edge: 'first' | 'last';
  readonly event: Event;
}

/**
 * The end of the list that the key of an open asks for. The items mount after the key, so the first
 * highlight of the open takes it.
 */
export function useOpenEdge(root: PopupRoot) {
  let current: OpenEdge | null = null;
  const refusal = useTimeout();
  const drop = () => {
    current = null;
  };
  watch(
    () => root.open,
    (open) => {
      if (!open) drop();
    },
    { flush: 'sync' },
  );
  return {
    /** Runs after an open request that no listener cancelled. */
    set(edge: OpenEdge['edge'], event: Event) {
      current = { edge, event };
      // The parent of a controlled root refuses the request when it does not open the root in the
      // task of the key.
      refusal.start(0, () => {
        if (!root.open) drop();
      });
    },
    drop,
    take() {
      const taken = current;
      drop();
      return taken;
    },
  };
}
