import type { Component } from 'vue';

const modules = import.meta.glob<{ default: Component }>(
  [
    '../../../docs/demos/*/hero/{css-modules,tailwind}/index.vue',
    '!../../../docs/demos/handbook-*/**',
  ],
  { eager: true },
);

export const heroes = Object.entries(modules).map(([path, module]) => ({
  name: path,
  component: module.default,
}));
