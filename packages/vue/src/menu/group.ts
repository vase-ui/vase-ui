import { inject, type InjectionKey } from 'vue';
import { createError } from '../common/createError';
import type { LabelledGroup } from '../common/registry';

export const groupLabelKey: InjectionKey<LabelledGroup> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'menu group label' : undefined,
);

/** The group of a label. A label with no group throws an error. */
export function injectGroup() {
  const group = inject(groupLabelKey, null);
  if (!group) {
    throw createError(32);
  }
  return group;
}
