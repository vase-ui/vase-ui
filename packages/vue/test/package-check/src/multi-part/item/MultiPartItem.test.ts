import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import PackageParts from '../../../../fixtures/PackageParts.vue';
import { mount } from '../../../../render';

describe('MultiPartItem', () => {
  it('emits select once for a trusted click', async () => {
    const onSelect = vi.fn<(event: MouseEvent) => void>();
    const { root } = mount(PackageParts, { onSelect });

    await userEvent.click(root.querySelector('button')!);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].isTrusted).toBe(true);
  });
});
