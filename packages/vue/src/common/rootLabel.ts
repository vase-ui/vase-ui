import { shallowReactive } from 'vue';
import { useIsHydrated } from './hydration';
import { firstId } from './id';
import { hasName } from './name';
import { register, type Named } from './registry';

/** The labels of a root that takes its name from a label in its content, such as `Meter.Label`. */
export function useRootLabel(attrs: Record<string, unknown>, labelId: string) {
  const labels = shallowReactive<Named[]>([]);
  const mounted = useIsHydrated();
  return {
    labels,
    addLabel: (label: Named) => register(labels, label),
    /** The `aria-labelledby` of the root. One of the developer wins in the merge. */
    labelledBy() {
      if (hasName(attrs)) return undefined;
      // A server writes the attributes of the root before the `setup` of a label in it, so the root
      // assumes a label until the mount.
      return firstId(labels) ?? (mounted.value ? undefined : labelId);
    },
  };
}
