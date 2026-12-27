import { describe, expect, onTestFinished, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { UseToastManagerReturnValue } from '@vase-ui/vue/toast';
import DialogParts from '../../test/fixtures/DialogParts.vue';
import ToastParts from '../../test/fixtures/ToastParts.vue';
import ToastTwoProviders from '../../test/fixtures/ToastTwoProviders.vue';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

type Manager = UseToastManagerReturnValue;
type Props = Record<string, unknown>;

const toastRoot = (id: string) => document.querySelector<HTMLElement>(`[data-id="${id}"]`);
const closeOf = (id: string) => toastRoot(id)!.querySelector<HTMLElement>('button:last-of-type')!;
const byId = (id: string) => document.getElementById(id)!;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Adds a `<style>` element to the document for the case. */
function style(css: string) {
  const element = document.head.appendChild(document.createElement('style'));
  element.textContent = css;
  onTestFinished(() => element.remove());
}

async function mountToasts(props: Props = {}) {
  const { exposed, unmount } = mount(ToastParts, props);
  await nextTick();
  return { manager: exposed.manager as Manager, unmount };
}

/** Adds the toasts and waits for their roots. */
async function added(manager: Manager, ...toasts: Props[]) {
  for (const toast of toasts) manager.add({ timeout: 0, ...toast });
  await waitFor(() => {
    for (const toast of toasts) expect(toastRoot(toast.id as string)).not.toBe(null);
  });
}

/** Adds a toast with `initialFocus` and waits for the focus on its close button. */
async function addedWithFocus(manager: Manager, id: string, toast: Props = {}) {
  manager.add({ id, title: id, timeout: 0, initialFocus: true, ...toast });
  await waitFor(() => expect(document.activeElement).toBe(closeOf(id)));
}

/** An element before the toasts that a press focuses with no focus ring. */
function pressTarget() {
  const element = document.createElement('div');
  element.tabIndex = 0;
  element.textContent = 'Origin';
  byId('toast-before').after(element);
  onTestFinished(() => element.remove());
  return element;
}

/** A drag of the mouse from the title of the toast, 60 px down. */
async function swipeDown(id: string) {
  const rect = toastRoot(id)!.querySelector('h2')!.getBoundingClientRect();
  const start = { x: rect.left + 4, y: rect.top + 4 };
  await userEvent.pointer({ coords: start, keys: '[MouseLeft>]' });
  for (const y of [20, 40, 60]) await userEvent.pointer({ coords: { x: start.x, y: start.y + y } });
  await userEvent.pointer({ coords: { x: start.x, y: start.y + 60 }, keys: '[/MouseLeft]' });
}

describe('the show', () => {
  test.each([
    {
      name: 'its close button',
      list: {},
      toast: {},
      target: (root: HTMLElement) => root.querySelector('button'),
    },
    {
      name: 'the element with `autofocus` before its close button',
      list: {},
      toast: { actionProps: { children: 'Undo', autofocus: true } },
      target: (root: HTMLElement) => root.querySelector('[autofocus]'),
    },
    {
      name: 'the root when its close button is disabled',
      list: { close: { disabled: true } },
      toast: {},
      target: (root: HTMLElement) => root,
    },
  ])('a toast with `initialFocus` takes the focus with no scroll: $name', async (row) => {
    style('[data-testid="viewport"] { margin-top: 3000px }');
    const { manager } = await mountToasts({ list: row.list });
    byId('toast-before').focus();
    manager.add({ id: 'a', title: 'A', timeout: 0, initialFocus: true, ...row.toast });
    await waitFor(() => expect(document.activeElement).toBe(row.target(toastRoot('a')!)));
    // WebKit scrolls to a focus a few milliseconds after the call.
    await wait(100);
    expect(window.scrollY).toBe(0);
  });

  test('a root that mounts again at an update or an add with the id moves no focus, and the record stays', async () => {
    const { manager } = await mountToasts({ list: { keyedByUpdate: true } });
    byId('toast-before').focus();
    await addedWithFocus(manager, 'a');
    byId('toast-after').focus();
    const first = toastRoot('a');
    manager.update('a', { title: 'Changed' });
    manager.add({ id: 'a', title: 'Added again', initialFocus: true });
    await waitFor(() => {
      expect(document.querySelectorAll('[data-id="a"]')).toHaveLength(1);
      expect(toastRoot('a')).not.toBe(first);
    });
    await nextTick();
    expect(document.activeElement).toBe(byId('toast-after'));
    closeOf('a').focus();
    manager.close('a');
    expect(document.activeElement).toBe(byId('toast-after'));
  });
});

describe('the close', () => {
  test.each([
    { name: '`Toast.Close`', close: () => userEvent.click(closeOf('a')) },
    { name: 'Escape', close: () => userEvent.keyboard('{Escape}') },
    {
      name: '`close(id)`',
      close: async (manager: Manager) => {
        manager.close('a');
        await nextTick();
      },
    },
    {
      name: '`close()`',
      close: async (manager: Manager) => {
        manager.close();
        await nextTick();
      },
    },
    { name: 'a swipe', close: () => swipeDown('a') },
  ])(
    'a close by $name gives the focus back to the element that had it, also with another toast open',
    async ({ close }) => {
      style('[data-testid="viewport"] { position: fixed; left: 200px; top: 200px; width: 300px }');
      const { manager } = await mountToasts();
      await added(manager, { id: 'other', title: 'Other' });
      byId('toast-before').focus();
      await addedWithFocus(manager, 'a');
      await close(manager);
      await waitFor(() =>
        expect(manager.toasts.value.some((toast) => toast.id === 'a')).toBe(false),
      );
      expect(document.activeElement).toBe(byId('toast-before'));
    },
  );

  test('a close by its timer gives the focus back when the focus has no ring', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'other', title: 'Other' });
    const origin = pressTarget();
    await userEvent.click(origin);
    expect(document.activeElement).toBe(origin);
    await addedWithFocus(manager, 'a', { timeout: 200 });
    expect(closeOf('a').matches(':focus-visible')).toBe(false);
    await waitFor(() => expect(toastRoot('a')).toBe(null));
    expect(document.activeElement).toBe(origin);
  });

  test.each([
    { name: 'on an element before the toasts', enter: () => Promise.resolve() },
    {
      name: 'on a toast that a press focused',
      enter: () => userEvent.click(toastRoot('c')!.querySelector('h2')!),
    },
    { name: 'on a toast after F6', enter: () => userEvent.keyboard('{F6}{Tab}') },
    {
      name: 'on the button after F6',
      enter: async () => {
        await userEvent.keyboard('{F6}{Tab}');
        closeOf('c').focus();
      },
    },
  ])(
    'each press on `Toast.Close` with the focus $name gives the focus back to the element that had it first',
    async ({ enter }) => {
      const { manager } = await mountToasts();
      const origin = pressTarget();
      await added(manager, ...['a', 'b', 'c'].map((id) => ({ id, title: id })));
      await userEvent.click(origin);
      await enter();
      for (const id of ['c', 'b', 'a']) {
        await userEvent.click(closeOf(id));
        await waitFor(() => expect(toastRoot(id)).toBe(null));
        expect(document.activeElement).toBe(origin);
      }
    },
  );

  const title = () => toastRoot('c')!.querySelector('h2')!;
  const action = () =>
    [...toastRoot('c')!.querySelectorAll('button')].find((each) => each.textContent === 'Undo')!;

  test.each([
    {
      name: 'a swipe after F6',
      close: async () => {
        await userEvent.keyboard('{F6}{Tab}');
        await swipeDown('c');
      },
      to: 'the element that had it',
    },
    {
      name: 'a press on `Toast.Action` after F6',
      close: async () => {
        await userEvent.keyboard('{F6}{Tab}');
        action().focus();
        await userEvent.click(action());
      },
      to: 'the element that had it',
    },
    {
      name: 'Enter on `Toast.Action` after a press',
      close: async () => {
        await userEvent.click(title());
        action().focus();
        await userEvent.keyboard('{Enter}');
      },
      to: 'the next toast',
    },
    {
      name: '`close(id)` after a press and a copy',
      close: async (manager: Manager) => {
        await userEvent.click(title());
        await userEvent.keyboard('{Control>}c{/Control}');
        manager.close('c');
      },
      to: 'the element that had it',
    },
    {
      name: 'Escape after a press',
      close: async () => {
        await userEvent.click(title());
        await userEvent.keyboard('{Escape}');
      },
      to: 'the next toast',
    },
    {
      name: 'the timer after a press and a key',
      close: async (manager: Manager) => {
        await userEvent.click(title());
        await userEvent.keyboard('{ArrowDown}');
        await userEvent.hover(byId('toast-before'));
        manager.update('c', { timeout: 50 });
      },
      to: 'the element that had it',
    },
  ])('a close by $name moves the focus to $to', async ({ close, to }) => {
    style('[data-testid="viewport"] { position: fixed; left: 200px; top: 200px; width: 300px }');
    const { manager } = await mountToasts();
    const origin = pressTarget();
    const actionProps = { children: 'Undo', onClick: () => manager.close('c') };
    await added(manager, ...['a', 'b', 'c'].map((id) => ({ id, title: id, actionProps })));
    await userEvent.click(origin);
    await close(manager);
    await waitFor(() => expect(manager.toasts.value).toHaveLength(2));
    expect(document.activeElement).toBe(to === 'the next toast' ? toastRoot('b') : origin);
  });

  test('a record of `<body>` blurs the focus', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'other', title: 'Other' });
    (document.activeElement as HTMLElement | null)?.blur();
    await addedWithFocus(manager, 'a');
    manager.close('a');
    expect(document.activeElement).toBe(document.body);
  });

  test.each([
    { name: 'on another toast', move: () => toastRoot('other')!.focus() },
    { name: 'outside the viewport', move: () => byId('toast-after').focus() },
  ])('a close with the focus $name moves no focus', async ({ move }) => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'other', title: 'Other' });
    byId('toast-before').focus();
    await addedWithFocus(manager, 'a');
    move();
    const focused = document.activeElement;
    manager.close('a');
    expect(document.activeElement).toBe(focused);
  });

  test.each([
    { name: 'out of the document', change: (element: HTMLElement) => element.remove() },
    {
      name: 'disabled',
      change: (element: HTMLElement) => ((element as HTMLInputElement).disabled = true),
    },
  ])(
    'a close with a record that is $name moves the focus as with no record',
    async ({ change }) => {
      const { manager } = await mountToasts();
      byId('toast-before').focus();
      await addedWithFocus(manager, 'a');
      change(byId('toast-before'));
      manager.close('a');
      expect(document.activeElement).toBe(document.body);
    },
  );
});

describe('a move of the focus after the show', () => {
  const pressText = async () => {
    const text = document.createElement('p');
    text.textContent = 'Text';
    byId('toast-before').after(text);
    onTestFinished(() => text.remove());
    await userEvent.click(text);
    expect(document.activeElement).toBe(document.body);
  };

  test.each([
    {
      name: 'to a field gives the focus back to the field',
      move: () => userEvent.click(byId('toast-after')),
      to: 'toast-after',
    },
    {
      name: 'to a field, and then to no element, gives the focus back to the field',
      move: async () => {
        await userEvent.click(byId('toast-after'));
        await pressText();
      },
      to: 'toast-after',
    },
    {
      name: 'to no element gives the focus back to the element that had it before the show',
      move: pressText,
      to: 'toast-before',
    },
  ])('a press on `Toast.Close` after a move $name', async ({ move, to }) => {
    const { manager } = await mountToasts();
    byId('toast-before').focus();
    await addedWithFocus(manager, 'a');
    await move();
    await userEvent.click(closeOf('a'));
    expect(manager.toasts.value).toEqual([]);
    expect(document.activeElement).toBe(byId(to));
  });

  test.each([
    { name: 'a press', close: (id: string) => userEvent.click(closeOf(id)) },
    { name: 'a key', close: () => userEvent.keyboard('{Tab}{Escape}') },
  ])(
    'the close of each of two toasts by $name gives the focus back to the field that had it last',
    async ({ close }) => {
      const { manager } = await mountToasts();
      byId('toast-before').focus();
      await addedWithFocus(manager, 'a');
      await addedWithFocus(manager, 'b');
      await userEvent.click(byId('toast-after'));
      for (const id of ['b', 'a']) {
        await close(id);
        expect(manager.toasts.value.some((toast) => toast.id === id)).toBe(false);
        expect(document.activeElement).toBe(byId('toast-after'));
      }
    },
  );

  test('to a menu in the toast gives the focus back to the element that had it before the show', async () => {
    const { manager } = await mountToasts({ list: { menu: true } });
    byId('toast-before').focus();
    await addedWithFocus(manager, 'a');
    const trigger = toastRoot('a')!.querySelector('[aria-haspopup="menu"]')!;
    await userEvent.click(trigger);
    await waitFor(() => expect(document.activeElement!.closest('[role="menu"]')).not.toBe(null));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    await userEvent.click(closeOf('a'));
    expect(manager.toasts.value).toEqual([]);
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('a close gives the focus back to a field in the shadow root of the toasts', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => host.remove());
    const shadow = host.attachShadow({ mode: 'open' });
    const field = shadow.appendChild(document.createElement('input'));
    const { manager } = await mountToasts({ portal: { to: shadow } });
    byId('toast-before').focus();
    manager.add({ id: 'a', title: 'a', timeout: 0, initialFocus: true });
    await waitFor(() => expect(shadow.activeElement).toHaveTextContent('Close'));
    const close = shadow.activeElement as HTMLElement;
    field.focus();
    close.focus();
    manager.close('a');
    expect(shadow.activeElement).toBe(field);
  });
});

describe('a popup that a toast opened', () => {
  const LEAVE = '.toast-leave-active { transition: opacity 2s } .toast-leave-to { opacity: 0 }';
  const inPopup = (role: string) =>
    waitFor(() => expect(document.activeElement!.closest(`[role="${role}"]`)).not.toBe(null));
  const triggerOf = (id: string) =>
    toastRoot(id)!.querySelector<HTMLElement>('[aria-haspopup="menu"]')!;

  async function openMenu(by: string) {
    if (by === 'a press') await userEvent.click(triggerOf('a'));
    else {
      triggerOf('a').focus();
      await userEvent.keyboard('{Enter}');
    }
    await inPopup('menu');
  }

  async function chooseItem(by: string) {
    if (by === 'a press') await userEvent.click(document.querySelector('[role="menuitem"]')!);
    else await userEvent.keyboard('{Enter}');
  }

  describe.each([
    { leave: 'no leave animation', css: '' },
    { leave: 'a leave animation', css: LEAVE },
  ])('with $leave', ({ css }) => {
    test.each([
      { by: 'a press', initialFocus: true, others: ['other'], to: 'toast-before' },
      { by: 'a key', initialFocus: true, others: ['other'], to: 'toast-before' },
      { by: 'a press', initialFocus: false, others: ['other'], to: 'toast-before' },
      { by: 'a key', initialFocus: false, others: ['other'], to: 'other' },
      { by: 'a key', initialFocus: false, others: [], to: 'toast-before' },
    ])(
      'a menu item that closes its toast by $by moves the focus to $to, with `initialFocus` $initialFocus and the other toasts $others',
      async ({ by, initialFocus, others, to }) => {
        style(css);
        const { manager } = await mountToasts({ list: { menu: true } });
        await added(manager, ...others.map((id) => ({ id, title: id })));
        byId('toast-before').focus();
        if (initialFocus) await addedWithFocus(manager, 'a');
        else await added(manager, { id: 'a', title: 'a' });
        await openMenu(by);
        await chooseItem(by);
        await waitFor(() => expect(document.querySelector('[role="menu"]')).toBe(null));
        expect(document.activeElement).toBe(toastRoot(to) ?? byId(to));
      },
    );
  });

  describe.each([
    { popup: 'no leave animation', props: {} },
    { popup: 'a leave animation', props: { menuLeave: true } },
    { popup: '`keepMounted`', props: { menuKept: true } },
  ])('a menu with $popup that Escape closed', ({ props }) => {
    const shownMenu = () => document.querySelector('[role="menu"]:not([hidden])');

    test.each([
      { from: 'toast-before', by: 'a press', close: '`Toast.Close`' },
      { from: 'toast-before', by: 'a key', close: '`Toast.Close`' },
      { from: 'toast-before', by: 'a press', close: 'the menu item' },
      { from: 'toast-before', by: 'a key', close: 'the menu item' },
      { from: 'no element', by: 'a press', close: '`Toast.Close`' },
    ])(
      'does not change where $close by $by gives the focus back: $from',
      async ({ from, by, close }) => {
        style(
          '.toast-menu-leave-active { transition: opacity 100ms } .toast-menu-leave-to { opacity: 0 }',
        );
        const { manager } = await mountToasts({ list: { menu: true, ...props } });
        await added(manager, { id: 'a', title: 'a' });
        byId('toast-before').focus();
        if (from === 'no element') byId('toast-before').blur();
        await openMenu(by);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(document.activeElement).toBe(triggerOf('a')));
        await waitFor(() => expect(shownMenu()).toBe(null));
        if (close === 'the menu item') {
          await openMenu(by);
          await chooseItem(by);
        } else if (by === 'a press') await userEvent.click(closeOf('a'));
        else await userEvent.keyboard('{Tab}{Enter}');
        await waitFor(() => expect(toastRoot('a')).toBe(null));
        await waitFor(() => expect(shownMenu()).toBe(null));
        expect(document.activeElement).toBe(document.getElementById(from) ?? document.body);
      },
    );
  });

  test.each([true, false])(
    'a dialog keeps the focus at the close of its toast, and its own close gives the focus back to the element that had it before the show, also after the show of another toast, with `initialFocus` %s',
    async (initialFocus) => {
      const root = reactive({
        open: false,
        'onUpdate:open': (open: boolean) => (root.open = open),
      });
      mount(DialogParts, { root, triggers: [] });
      const { manager } = await mountToasts();
      byId('toast-before').focus();
      const actionProps = { children: 'Details', onClick: () => (root.open = true) };
      if (initialFocus) await addedWithFocus(manager, 'a', { actionProps });
      else await added(manager, { id: 'a', title: 'a', actionProps });
      await userEvent.click(toastRoot('a')!.querySelector('button')!);
      await inPopup('dialog');
      const focused = document.activeElement;
      manager.close('a');
      await waitFor(() => expect(toastRoot('a')).toBe(null));
      expect(document.activeElement).toBe(focused);
      await userEvent.keyboard('{Tab}');
      await added(manager, { id: 'b', title: 'b' });
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBe(null));
      expect(document.activeElement).toBe(byId('toast-before'));
    },
  );
});

test('two toasts of two providers with no `initialFocus` give the focus back in turn', async () => {
  const { exposed } = mount(ToastTwoProviders);
  await nextTick();
  byId('toast-before').focus();
  for (const [id, manager] of [
    ['a', exposed.first as Manager],
    ['b', exposed.second as Manager],
  ] as const) {
    await added(manager, { id, title: id });
    closeOf(id).focus();
  }
  (exposed.second as Manager).close('b');
  expect(document.activeElement).toBe(closeOf('a'));
  await waitFor(() => expect(toastRoot('b')).toBe(null));
  (exposed.first as Manager).close('a');
  expect(document.activeElement).toBe(byId('toast-before'));
});

describe('two toasts with `initialFocus`', () => {
  test('of two providers give the focus back in turn', async () => {
    const { exposed } = mount(ToastTwoProviders);
    await nextTick();
    byId('toast-before').focus();
    await addedWithFocus(exposed.first as Manager, 'a');
    await addedWithFocus(exposed.second as Manager, 'b');
    (exposed.second as Manager).close('b');
    expect(document.activeElement).toBe(closeOf('a'));
    (exposed.first as Manager).close('a');
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('a close of the second gives the focus to the close button of the first; a close of the first then gives it to the element that had it', async () => {
    const { manager } = await mountToasts();
    byId('toast-before').focus();
    await addedWithFocus(manager, 'a');
    await addedWithFocus(manager, 'b');
    manager.close('b');
    expect(document.activeElement).toBe(closeOf('a'));
    manager.close('a');
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test.each([
    { name: 'in the same task', update: false },
    { name: 'during the leave of the first', update: true },
  ])(
    'a close of the first with the focus in the second keeps the focus; a close of the second $name gives it to the element that had it before the first',
    async ({ update }) => {
      style('.toast-leave-active { transition: opacity 2s } .toast-leave-to { opacity: 0 }');
      const { manager } = await mountToasts();
      byId('toast-before').focus();
      await addedWithFocus(manager, 'a');
      await addedWithFocus(manager, 'b');
      const focused = document.activeElement;
      manager.close('a');
      expect(document.activeElement).toBe(focused);
      // An `await` lets Vue update the list, which unmounts the root of the first toast.
      if (update) await nextTick();
      manager.close('b');
      expect(document.activeElement).toBe(byId('toast-before'));
    },
  );
});

describe('the unmount', () => {
  test.each(['viewport', 'provider'])(
    'an unmount of the %s with the focus in the toast gives the focus back',
    async (part) => {
      const origin = document.body.appendChild(document.createElement('button'));
      origin.textContent = 'Origin';
      onTestFinished(() => origin.remove());
      const list = reactive({ withoutViewport: false });
      const { manager, unmount } = await mountToasts({ list });
      origin.focus();
      await addedWithFocus(manager, 'a');
      if (part === 'viewport') list.withoutViewport = true;
      else unmount();
      await nextTick();
      expect(document.activeElement).toBe(origin);
    },
  );
});
