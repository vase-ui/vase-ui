import { test } from 'vitest';
import { commands } from 'vitest/browser';
import { reactive } from 'vue';
import type { App, Component } from 'vue';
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

async function fixture(
  name: 'Suspense' | 'Replacement' | 'RouterLink',
  props: Record<string, unknown> = {},
) {
  const file = `/test/fixtures/Probe${name}.vue`;
  await commands.compileProbe(file);
  return createAppOf((await fixtures[file]()).default, props, false);
}

export async function probe(
  application: App | Promise<App>,
  check: (root: Element) => boolean | Promise<boolean>,
) {
  try {
    const app = await application;
    const root = document.createElement('div');
    app.config.warnHandler = () => {};
    let failed = false;
    app.config.errorHandler = () => {
      failed = true;
    };
    app.mount(root);
    let supported: boolean;
    try {
      await flushMicrotasks();
      supported = await check(root);
    } finally {
      app.unmount();
    }
    return supported && !failed;
  } catch {
    return false;
  }
}

async function probeApp(): Promise<AppSupport> {
  const initial = Promise.withResolvers<void>();
  const suspense = await probe(fixture('Suspense', { gate: initial.promise }), async (root) => {
    const fallback = root.textContent;
    initial.resolve();
    await flushMicrotasks();
    return fallback === 'Wait' && root.textContent === 'Ready';
  });

  const scene = reactive({ replace: false });
  const next = Promise.withResolvers<void>();
  const replacement = await probe(
    fixture('Replacement', { scene, gate: next.promise }),
    async (root) => {
      const old = root.querySelector('span');
      scene.replace = true;
      await flushMicrotasks();
      const kept = old && root.contains(old) && root.textContent === 'Old';
      next.resolve();
      await flushMicrotasks();
      return !!kept && root.textContent === 'New';
    },
  );

  const routerLink = await probe(
    fixture('RouterLink'),
    (root) => root.querySelector('a[href="/"]')?.textContent === 'Home',
  );

  const support = { suspense, replacement, routerLink };
  await commands.appSupport(support);
  return support;
}

export const supports = (await commands.appSupport()) ?? (await probeApp());

export function probeTest(supported: boolean, reason: string) {
  return test.extend('support', { auto: true }, ({ skip }) => {
    skip(!supported, reason);
  });
}

export const routerLinkTest = probeTest(
  supports.routerLink,
  'This app cannot render RouterLink (vue-router).',
);
