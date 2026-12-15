import { expect, inject, it, onTestFinished, vi } from 'vitest';
import * as Vue from 'vue';
import { createTestApp, installPartsInterop } from './testApp';
import VaporRoot from './VaporRoot.vue';

const content = () => Vue.h('span', 'Content');

function mountContent(mode: 'vdom' | 'vapor') {
  const app = createTestApp(content, mode);
  const container = document.createElement('div');
  app.mount(container);
  onTestFinished(() => app.unmount());
  expect(container.textContent).toBe('Content');
  return app._component;
}

it('mounts the content as the root of a virtual DOM app', () => {
  expect(mountContent('vdom')).toBe(content);
});

it('mounts the content inside a Vapor root with interop', () => {
  if (!('createVaporApp' in Vue)) {
    expect(() => createTestApp(content, 'vapor')).toThrow('need Vue 3.6');
    return;
  }
  expect(mountContent('vapor')).toMatchObject(VaporRoot);
});

it('returns the same app without interop for virtual DOM parts', () => {
  const app = Vue.createApp(content);
  const use = vi.spyOn(app, 'use');
  expect(installPartsInterop(app, 'vdom')).toBe(app);
  expect(use).not.toHaveBeenCalled();
});

it('uses the part mode of the project by default', () => {
  const app = Vue.createApp(content);
  const explicit = Vue.createApp(content);
  const use = vi.spyOn(app, 'use');
  const expected = vi.spyOn(explicit, 'use');
  installPartsInterop(explicit, inject('testParts'));
  expect(installPartsInterop(app)).toBe(app);
  expect(use.mock.calls).toEqual(expected.mock.calls);
});

it('installs interop once for Vapor parts and returns the same app', () => {
  const app = Vue.createApp(content);
  const use = vi.spyOn(app, 'use');
  if (!('vaporInteropPlugin' in Vue)) {
    expect(() => installPartsInterop(app, 'vapor')).toThrow('need Vue 3.6');
    return;
  }
  expect(installPartsInterop(app, 'vapor')).toBe(app);
  expect(use).toHaveBeenCalledExactlyOnceWith(Vue.vaporInteropPlugin);
});
