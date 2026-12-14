import type { Component } from 'vue';

const modules = import.meta.glob<{ default: Component }>(
  ['../../../docs/demos/*/hero/tailwind/index.vue', '!../../../docs/demos/handbook-*/**'],
  { eager: true },
);

export const heroes = Object.entries(modules).map(([path, module]) => ({
  name: path.split('/').at(-4) ?? path,
  component: module.default,
}));
