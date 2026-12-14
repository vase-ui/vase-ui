import { commands } from 'vitest/browser';
import { reactive } from 'vue';
import type { Component } from 'vue';
import { flushMicrotasks } from './flushMicrotasks';
import { createAppOf } from './render';

export interface AppSupport {
  suspense: boolean;
  replacement: boolean;
  routerLink: boolean;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    compileProbe: (file: string) => Promise<void>;
    appSupport: (support?: AppSupport) => Promise<AppSupport | undefined>;
  }
}

const fixtures = import.meta.glob<{ default: Component }>('/test/fixtures/Probe*.vue');

async function probe(
  name: 'Suspense' | 'Replacement' | 'RouterLink',
  props: Record<string, unknown>,
  check: (root: Element) => boolean | Promise<boolean>,
) {
  try {
    const file = `/test/fixtures/Probe${name}.vue`;
    await commands.compileProbe(file);
    const app = createAppOf((await fixtures[file]()).default, props, false);
    const root = document.createElement('div');
    app.config.warnHandler = () => {};
    try {
      app.mount(root);
      await flushMicrotasks();
      return await check(root);
    } finally {
      app.unmount();
    }
  } catch {
    return false;
  }
}

async function probeApp(): Promise<AppSupport> {
  const initial = Promise.withResolvers<void>();
  const suspense = await probe('Suspense', { gate: initial.promise }, async (root) => {
    const fallback = root.textContent;
    initial.resolve();
    await flushMicrotasks();
    return fallback === 'Wait' && root.textContent === 'Ready';
  });

  const scene = reactive({ replace: false });
  const next = Promise.withResolvers<void>();
  const replacement = await probe('Replacement', { scene, gate: next.promise }, async (root) => {
    const old = root.querySelector('span');
    scene.replace = true;
    await flushMicrotasks();
    const kept = old && root.contains(old) && root.textContent === 'Old';
    next.resolve();
    await flushMicrotasks();
    return !!kept && root.textContent === 'New';
  });

  const routerLink = await probe(
    'RouterLink',
    {},
    (root) => root.querySelector('a[href="/"]')?.textContent === 'Home',
  );

  const support = { suspense, replacement, routerLink };
  await commands.appSupport(support);
  return support;
}

export const supports = (await commands.appSupport()) ?? (await probeApp());
