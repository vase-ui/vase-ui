import { inject } from 'vitest';
import type { Slots } from 'vue';
import VaporLabels from './fixtures/VaporLabels.vue';
import { mount } from './render';

export function vaporLabels(): Slots | undefined {
  if (inject('app') !== 'vapor') return undefined;
  return mount(VaporLabels).exposed.labels as Slots;
}
