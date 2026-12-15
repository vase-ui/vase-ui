import type { Component, VNodeChild } from 'vue';

// Vue 3.5 has no VaporComponent export.
type VaporComponent = typeof import('vue') extends {
  createVaporApp: (root: infer T) => unknown;
}
  ? T
  : never;

// `Component` also accepts a vnode. Each copy of a label needs its own vnode.
export type RichLabel = ((Component | VaporComponent) & { shapeFlag?: never }) | (() => VNodeChild);

export function isRichLabel(label: unknown): label is RichLabel {
  return typeof label === 'function' || (typeof label === 'object' && label !== null);
}
