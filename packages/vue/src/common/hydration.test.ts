import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import HydrationState from '../../test/fixtures/HydrationState.vue';
import { mount } from '../../test/render';

describe('hydration', () => {
  describe('useIsHydrated', () => {
    it('reports hydrated once mounted on the client', async () => {
      const { root } = mount(HydrationState);
      await nextTick();
      expect(root.querySelector('[data-testid="hydrated"]')).toHaveTextContent('yes');
    });
  });

  describe('useIsHydrating', () => {
    it('does not report hydrating for a client-only mount', async () => {
      const { root } = mount(HydrationState);
      await nextTick();
      expect(root.querySelector('[data-testid="hydrating"]')).toHaveTextContent('no');
    });
  });
});
