import { computed, inject, provide, shallowReactive, type InjectionKey } from 'vue';
import { createError } from '../common/createError';

/** What a group gives to its label. */
export interface MenuGroupForLabel {
  /** Adds a label. The group names the last one. Returns the function that removes it. */
  addLabel(label: { readonly id: string | undefined }): () => void;
}

export const groupLabelKey: InjectionKey<MenuGroupForLabel> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'menu group label' : undefined,
);

/** The `id` of the label of the group, while it is mounted. */
export function useGroupLabel() {
  const labels = shallowReactive<{ readonly id: string | undefined }[]>([]);
  provide(groupLabelKey, {
    // A template can mount the new label before it unmounts the old one.
    addLabel(label) {
      labels.push(label);
      return () => labels.splice(labels.indexOf(label), 1);
    },
  });
  return computed(() => labels.at(-1)?.id);
}

/** The group of a label. A label with no group throws an error. */
export function injectGroup() {
  const group = inject(groupLabelKey, null);
  if (!group) {
    throw createError(32);
  }
  return group;
}
