import { describe, expect, it, vi } from 'vitest';
import PackageParts from '../../../fixtures/PackageParts.vue';
import { mount } from '../../../render';

describe('SinglePart', () => {
  it('renders in a browser', () => {
    // `SinglePart` writes a development marker on purpose. The package check
    // (`packages/vue/scripts/checkPackage.ts`) makes sure that a production bundle does not
    // contain it.
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { root } = mount(PackageParts);

    const element = root.querySelector('[data-single-part]');
    expect(element).toHaveAttribute('data-orientation', 'vertical');
    expect(element).toBeVisible();
    expect(warnSpy).toHaveBeenCalledExactlyOnceWith('package-check development marker');
  });
});
