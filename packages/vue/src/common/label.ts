import type { Component, VNodeChild } from 'vue';

// Vue's Component type also accepts a vnode. Each copy of a label needs its own vnode.
export type RichLabel = (Component & { shapeFlag?: never }) | (() => VNodeChild);

export function isRichLabel(label: unknown): label is RichLabel {
  return typeof label === 'function' || (typeof label === 'object' && label !== null);
}
