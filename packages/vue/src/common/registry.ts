import { computed, provide, shallowReactive, type InjectionKey } from 'vue';

/** Adds an item to a list. Returns the function that removes it. */
export function register<T>(list: T[], item: T) {
  list.push(item);
  return () => {
    const index = list.indexOf(item);
    if (index !== -1) list.splice(index, 1);
  };
}

/** A part with an `id` that another part names. */
export interface Named {
  readonly id: string | undefined;
}

/** What a group gives to its label. */
export interface LabelledGroup {
  /** Adds a label. The group names the last one. Returns the function that removes it. */
  addLabel(label: Named): () => void;
}

/** Provides a group to its label. Gives the `id` of the label, while it is mounted. */
export function useGroupLabel(key: InjectionKey<LabelledGroup>) {
  const labels = shallowReactive<Named[]>([]);
  // A template can mount the new label before it unmounts the old one.
  provide(key, { addLabel: (label) => register(labels, label) });
  return computed(() => labels.at(-1)?.id);
}
