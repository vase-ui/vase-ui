import userEvent from '@testing-library/user-event';
import { nextTick } from 'vue';
import type { Component } from 'vue';
import FramedDemo from './fixtures/FramedDemo.vue';
import { mount } from './render';
import { waitForLaterMillisecond } from './wait';

export function mountDemo(component: Component, props?: Record<string, unknown>) {
  return waitForLaterMillisecond(async () => {
    const { root, unmount } = mount(component, props);
    await nextTick();
    return { container: root, unmount, user: userEvent.setup({ document }) };
  });
}

export async function mountFramedDemo(demo: Component, variant: string, disabled = false) {
  const { container, unmount, user } = await mountDemo(FramedDemo, { demo, variant, disabled });
  return { frame: container.querySelector<HTMLElement>('.demo-frame')!, unmount, user };
}
