import { describe, expect, it, onTestFinished } from 'vitest';
import { nextTick, reactive } from 'vue';
import StyleProvider from '../../test/fixtures/StyleProvider.vue';
import { mount } from '../../test/render';
import { styleDisableScrollbar } from './styles';

describe('useStyleDisableScrollbar', () => {
  it('keeps the style across targets in one root and moves it with the active target', async () => {
    const host = document.createElement('div');
    const destination = document.createElement('div');
    document.body.append(host, destination);
    onTestFinished(() => {
      host.remove();
      destination.remove();
    });
    const root = host.attachShadow({ mode: 'open' });
    const nextRoot = destination.attachShadow({ mode: 'open' });
    const first = document.createElement('div');
    const second = document.createElement('div');
    root.append(first, second);
    const scene = reactive({ nonce: 'first', target: first });
    const { unmount } = mount(StyleProvider, { scene });
    const style = root.querySelector('style');
    expect(style?.textContent).toBe(styleDisableScrollbar.css);
    expect(style?.nonce).toBe('first');

    scene.nonce = 'second';
    scene.target = second;
    await nextTick();
    expect(root.querySelector('style')).toBe(style);
    expect(style?.nonce).toBe('first');

    const moved = new Promise<string | undefined>((resolve) => {
      const observer = new MutationObserver(() => {
        observer.disconnect();
        resolve(nextRoot.querySelector('style')?.textContent);
      });
      observer.observe(root, { childList: true });
      onTestFinished(() => observer.disconnect());
    });
    nextRoot.append(second);
    expect(await moved).toBe(styleDisableScrollbar.css);
    expect(nextRoot.querySelector('style')?.nonce).toBe('second');
    expect(root.querySelector('style')).toBeNull();
    unmount();
    expect(nextRoot.querySelector('style')).toBeNull();
  });
});
