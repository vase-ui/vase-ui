import axe from 'axe-core';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { h, nextTick, reactive, watchEffect, type Component } from 'vue';
import type { UseToastManagerReturnValue } from '@vase-ui/vue/toast';
import { isInaccessible, within } from '../../test';
import { chromiumNodes } from '../../test/accessibilityTree';
import { finishAnimations } from '../../test/animation';
import { expectNoAxeViolations } from '../../test/axe';
import BoldTitle from '../../test/fixtures/BoldTitle.vue';
import DialogParts from '../../test/fixtures/DialogParts.vue';
import DialogWithInnerPopup from '../../test/fixtures/DialogWithInnerPopup.vue';
import DrawerParts from '../../test/fixtures/DrawerParts.vue';
import PopoverParts from '../../test/fixtures/PopoverParts.vue';
import SaveFailed from '../../test/fixtures/SaveFailed.vue';
import SavedDescription from '../../test/fixtures/SavedDescription.vue';
import ToastAnchored from '../../test/fixtures/ToastAnchored.vue';
import ToastConformance from '../../test/fixtures/ToastConformance.vue';
import ToastDetails from '../../test/fixtures/ToastDetails.vue';
import ToastElementSlots from '../../test/fixtures/ToastElementSlots.vue';
import ToastLabelInTransition from '../../test/fixtures/ToastLabelInTransition.vue';
import ToastLabelSlots, { type LabelSlot } from '../../test/fixtures/ToastLabelSlots.vue';
import ToastLink from '../../test/fixtures/ToastLink.vue';
import ToastPartAlone from '../../test/fixtures/ToastPartAlone.vue';
import ToastParts from '../../test/fixtures/ToastParts.vue';
import ToastServer from '../../test/fixtures/ToastServer.vue';
import ToastTwoProviders from '../../test/fixtures/ToastTwoProviders.vue';
import { flushMicrotasks } from '../../test/flushMicrotasks';
import { clientCenter, firePointer, touchDrag } from '../../test/pointer';
import { mount, mountError } from '../../test/render';
import { takeReportedMessages } from '../../test/reportedMessages';
import { vnodeLabelCases } from '../../test/vnodeLabelCases';
import { waitFor } from '../../test/waitFor';

type Manager = UseToastManagerReturnValue<{ note?: string }>;
type Props = Record<string, unknown>;

const viewport = () => document.querySelector<HTMLElement>('[data-testid="viewport"]')!;
const toastRoot = (id: string) => document.querySelector<HTMLElement>(`[data-id="${id}"]`);
const byId = (id: string) => document.getElementById(id)!;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

/** Adds the toasts, each with an action that closes it. */
async function addedWithAction(manager: Manager, ...toasts: Props[]) {
  await added(
    manager,
    ...toasts.map((toast) => ({
      title: toast.id,
      actionProps: { children: 'Undo', onClick: () => manager.close(toast.id as string) },
      ...toast,
    })),
  );
}

/** Adds a `<style>` element to the document for the case. */
function style(css: string) {
  const element = document.head.appendChild(document.createElement('style'));
  element.textContent = css;
  onTestFinished(() => element.remove());
}

/**
 * Records additions and text changes in live regions. The NVDA tests check actual speech.
 */
function listenForAnnouncements(container: Node = document) {
  const heard: string[] = [];
  const elementOf = (node: Node) => (node instanceof Element ? node : node.parentElement);
  const record = (records: MutationRecord[]) => {
    for (const { type, target, addedNodes } of records) {
      for (const node of type === 'characterData' ? [target] : addedNodes) {
        const element = elementOf(node);
        const text = node.textContent?.trim();
        if (
          (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) &&
          text &&
          element &&
          !element.closest('[aria-hidden="true"], [aria-live="off"]') &&
          element.closest(
            '[role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]',
          )
        ) {
          heard.push(text);
        }
      }
    }
  };
  const observer = new MutationObserver(record);
  observer.observe(container, { childList: true, characterData: true, subtree: true });
  return () => {
    record(observer.takeRecords());
    observer.disconnect();
    return heard;
  };
}

/** Adds the first control of the page. Tab reaches it when it starts again at the top. */
function firstControl() {
  const button = document.createElement('button');
  button.textContent = 'First';
  byId('toast-before').before(button);
  onTestFinished(() => button.remove());
}

async function pressF6() {
  await userEvent.keyboard('{F6}');
}

/** Moves the keyboard focus into the viewport, as a person does with F6. */
async function focusViewport() {
  byId('toast-before').focus();
  await pressF6();
  expect(document.activeElement).toBe(viewport());
}

/**
 * A keydown of F6 to dispatch. In Firefox, a real F6 that no listener prevents moves the focus out
 * of the page.
 */
function f6Event() {
  return new KeyboardEvent('keydown', { key: 'F6', bubbles: true, cancelable: true });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('the parts', () => {
  test('render their elements with their roles; a template ref of the viewport has element; the attributes of the developer win', async () => {
    const { exposed } = mount(ToastParts, {
      list: {
        viewport: { 'aria-relevant': 'additions' },
        root: { role: 'dialog', 'aria-modal': 'true' },
      },
    });
    await nextTick();
    const manager = exposed.manager as Manager;
    await added(manager, {
      id: 'a',
      title: 'Title',
      description: 'Description',
      actionProps: { children: 'Undo' },
    });
    const region = viewport();
    expect(region.localName).toBe('div');
    expect(region.parentElement).toBe(document.body);
    expect(region).toHaveAttribute('role', 'region');
    expect(region).toHaveAttribute('tabindex', '-1');
    expect(region).not.toHaveAttribute('aria-live');
    expect(region).not.toHaveAttribute('aria-atomic');
    expect(region).toHaveAttribute('aria-relevant', 'additions');
    const root = toastRoot('a')!;
    expect(root.localName).toBe('div');
    expect(root).toHaveAttribute('role', 'dialog');
    expect(root).toHaveAttribute('tabindex', '0');
    expect(root).toHaveAttribute('aria-modal', 'true');
    const title = root.querySelector('h2')!;
    const description = root.querySelector('p')!;
    expect(title).toHaveTextContent('Title');
    expect(description).toHaveTextContent('Description');
    expect(root).toHaveAttribute('aria-labelledby', title.id);
    expect(root).toHaveAttribute('aria-describedby', description.id);
    const [action, close] = root.querySelectorAll('button');
    expect(action).toHaveTextContent('Undo');
    expect(action).toHaveAttribute('type', 'button');
    expect(close).toHaveTextContent('Close');
    expect(close).toHaveAttribute('type', 'button');
    await expectNoAxeViolations(region, { rules: { region: { enabled: false } } });
  });

  test('render the tag of `as`; a button part on another tag is a button with a tab stop and no `type`', async () => {
    const { manager } = await mountToasts({
      list: { root: { as: 'section' }, action: { as: 'span' }, title: { as: 'h3' } },
    });
    await added(manager, { id: 'a', title: 'Title', actionProps: { children: 'Undo' } });
    const root = toastRoot('a')!;
    expect(root.localName).toBe('section');
    expect(root.querySelector('h3')).toHaveTextContent('Title');
    const action = root.querySelector('span[role="button"]')!;
    expect(action).toHaveTextContent('Undo');
    expect(action).toHaveAttribute('tabindex', '0');
    expect(action).not.toHaveAttribute('type');
  });

  test('the `element` slot renders the element of the developer with the props; the sentinels of the viewport are beside it', async () => {
    mount(ToastElementSlots);
    await waitFor(() => expect(toastRoot('a')).not.toBe(null));
    const region = document.querySelector<HTMLElement>('section[role="region"]')!;
    const root = toastRoot('a')!;
    expect(root.localName).toBe('article');
    expect(root).toHaveAttribute('role', 'group');
    expect(root).toHaveAttribute('aria-labelledby', root.querySelector('h2')!.id);
    expect(region).toHaveAttribute('data-expanded-state', 'false');
    byId('toast-before').focus();
    await pressF6();
    expect(document.activeElement).toBe(region);
    expect(region.previousElementSibling).toHaveAttribute('tabindex', '0');
    expect(region.nextElementSibling).toHaveAttribute('tabindex', '0');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(root);
    expect(root).toHaveAttribute('role', 'group');
  });
});

describe('the API of each part', () => {
  const TAGS: Record<string, string> = {
    Viewport: 'div',
    Root: 'div',
    Content: 'div',
    Title: 'h2',
    Description: 'p',
    Action: 'button',
    Close: 'button',
    Positioner: 'div',
    Arrow: 'div',
  };
  const PARTS = Object.keys(TAGS);
  const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`)!;

  test('each part renders its element and gives it to a template ref; the attributes, the class and the style of the developer reach it', async () => {
    const attributes = Object.fromEntries(
      PARTS.map((name) => [
        name,
        { 'data-testid': `${name}-test`, class: 'mine', style: { color: 'red' } },
      ]),
    );
    const { exposed } = mount(ToastConformance, { attributes });
    await nextTick();
    for (const name of PARTS) {
      const element = part(name);
      expect(element.localName, name).toBe(TAGS[name]);
      expect(element, name).toHaveAttribute('data-testid', `${name}-test`);
      expect(element, name).toHaveClass('mine');
      expect(element.style.color, name).toBe('red');
      expect(exposed.parts[name].element, name).toBe(element);
    }
  });

  test('with `as`, each part renders that tag with its content, and a template ref gives it', async () => {
    const as = Object.fromEntries(PARTS.map((name) => [name, 'section']));
    const { exposed } = mount(ToastConformance, { as });
    await nextTick();
    for (const name of PARTS) {
      expect(part(name).localName, name).toBe('section');
      expect(exposed.parts[name].element, name).toBe(part(name));
    }
    expect(part('Title')).toHaveTextContent('Title');
    expect(part('Description')).toHaveTextContent('Description');
    expect(part('Action')).toHaveTextContent('Undo');
    expect(part('Close')).toHaveAttribute('role', 'button');
    expect(part('Root')).toHaveAttribute('aria-labelledby', part('Title').id);
  });

  test('the `element` slot of each part renders the element of the developer with the props of the part, and a template ref gives it', async () => {
    const { exposed } = mount(ToastConformance, { slots: true });
    await nextTick();
    for (const name of PARTS) {
      expect(part(name).localName, name).toBe('section');
      expect(exposed.parts[name].element, name).toBe(part(name));
    }
    expect(part('Viewport')).toHaveAttribute('role', 'region');
    expect(part('Root')).toHaveAttribute('role', 'group');
    expect(part('Root')).toHaveAttribute('aria-labelledby', part('Title').id);
    expect(part('Root')).toHaveAttribute('aria-describedby', part('Description').id);
    // A collapsed stack takes Close out of the tab order.
    for (const [name, tabindex] of [
      ['Action', '0'],
      ['Close', '-1'],
    ] as const) {
      expect(part(name), name).toHaveAttribute('role', 'button');
      expect(part(name), name).toHaveAttribute('tabindex', tabindex);
    }
    expect(part('Arrow')).toHaveAttribute('aria-hidden', 'true');
    expect(part('Positioner')).toHaveAttribute('data-side', 'top');
  });
});

describe('the list', () => {
  test('add gives the id; a new id has the prefix of the library; the newest toast is first', async () => {
    const { manager } = await mountToasts();
    const first = manager.add({ title: 'One' });
    const second = manager.add({ title: 'Two' });
    expect(first).toMatch(/^vase-ui-toast-\d+$/);
    expect(second).not.toBe(first);
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual([second, first]);
  });

  test('an add with the id of an open toast updates that toast and counts the update; a generated id does not update a toast with the id `toast-1`', async () => {
    const { manager } = await mountToasts();
    manager.add({ id: 'toast-1', title: 'Mine' });
    const generated = manager.add({ title: 'Generated' });
    expect(generated).not.toBe('toast-1');
    expect(manager.add({ id: 'toast-1', title: 'Again' })).toBe('toast-1');
    expect(manager.toasts.value).toHaveLength(2);
    const mine = manager.toasts.value.find((toast) => toast.id === 'toast-1')!;
    expect(mine.title).toBe('Again');
    expect(mine.updateKey).toBe(1);
  });

  test('update replaces each given value and `data` as a whole; a function gets the toast; an id that is not open changes nothing and calls no function', async () => {
    const { manager } = await mountToasts();
    manager.add({ id: 'a', title: 'One', description: 'Kept', data: { note: 'first' } });
    manager.update('a', { title: 'Two', data: {} });
    expect(manager.toasts.value[0]).toMatchObject({
      title: 'Two',
      description: 'Kept',
      data: {},
      updateKey: 1,
    });
    manager.update('a', (toast) => {
      expect(toast.title).toBe('Two');
      return { title: 'Two!' };
    });
    expect(manager.toasts.value[0]!.title).toBe('Two!');
    const updater = vi.fn(() => ({}));
    const before = manager.toasts.value;
    manager.update('missing', updater);
    expect(updater).not.toHaveBeenCalled();
    expect(manager.toasts.value).toBe(before);
    manager.close('a');
    manager.update('a', updater);
    expect(updater).not.toHaveBeenCalled();
    expect(manager.toasts.value).toEqual([]);
  });

  test('`data: undefined` clears the data, and an update with no `data` keeps it; a function gets a toast with no data as `undefined`; a function in `data` is the value', async () => {
    const { manager } = await mountToasts();
    const value = () => 'value';
    manager.add({ id: 'a' });
    const updater = vi.fn((toast: { data?: unknown }) => ({ data: toast.data ?? { note: 'new' } }));
    manager.update('a', updater);
    expect(updater.mock.calls[0]![0].data).toBe(undefined);
    expect(manager.toasts.value[0]!.data).toEqual({ note: 'new' });
    manager.update('a', { title: 'Saved' });
    expect(manager.toasts.value[0]!.data).toEqual({ note: 'new' });
    manager.update('a', { data: undefined });
    expect(manager.toasts.value[0]!.data).toBe(undefined);
    manager.update('a', { data: value as never });
    expect(manager.toasts.value[0]!.data).toBe(value);
  });

  test('a toast that a function of `update` adds stays; a toast that the function closes stays closed', async () => {
    const { manager } = await mountToasts();
    manager.add({ id: 'a', data: { note: 'one' } });
    manager.update('a', () => {
      manager.add({ id: 'b' });
      return { data: { note: 'two' } };
    });
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['b', 'a']);
    expect(manager.toasts.value[1]!.data).toEqual({ note: 'two' });
    manager.update('a', () => {
      manager.close('a');
      return { data: { note: 'three' } };
    });
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['b']);
  });

  test('an add with the id of an open toast replaces its `data`, and an add with no `data` keeps it; a function is the value', async () => {
    const { manager } = await mountToasts();
    const value = () => 'first';
    const next = () => 'second';
    manager.add({ id: 'a', data: value as never });
    manager.add({ id: 'a', data: next as never });
    expect(manager.toasts.value[0]!.data).toBe(next);
    manager.add({ id: 'a', data: { note: 'ok' } });
    expect(manager.toasts.value[0]!.data).toEqual({ note: 'ok' });
    manager.add({ id: 'a', title: 'Still' });
    expect(manager.toasts.value[0]!.data).toEqual({ note: 'ok' });
  });

  test('an `onClose` that closes each toast closes each other toast one time', async () => {
    const { manager } = await mountToasts();
    const second = vi.fn();
    const first = vi.fn(() => manager.close());
    manager.add({ id: 'a', onClose: first });
    manager.add({ id: 'b', onClose: second });
    manager.close('a');
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(manager.toasts.value).toEqual([]);
  });

  test('a close of a toast takes the next toast out of the limit; an add with the id of a limited toast keeps it in place and limited', async () => {
    const { manager } = await mountToasts({ provider: { limit: 1 } });
    await added(manager, { id: 'save', title: 'Saving' }, { id: 'other', title: 'Other' });
    expect(toastRoot('save')).toHaveAttribute('inert');
    manager.add({ id: 'save', title: 'Saved', timeout: 0 });
    await nextTick();
    expect(manager.toasts.value.map((toast) => [toast.id, toast.limited])).toEqual([
      ['other', false],
      ['save', true],
    ]);
    expect(toastRoot('save')).toHaveAttribute('inert');
    expect(toastRoot('save')).toHaveTextContent('Saved');
    manager.close('other');
    await nextTick();
    expect(toastRoot('save')).not.toHaveAttribute('inert');
  });

  test('a root that gets a copy of its toast object has its index and its offset, and its close button closes it', async () => {
    const { manager } = await mountToasts({ list: { copies: true } });
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' });
    expect(
      ['c', 'b', 'a'].map((id) => toastRoot(id)!.style.getPropertyValue('--toast-index')),
    ).toEqual(['0', '1', '2']);
    await waitFor(() =>
      expect(toastRoot('b')!.style.getPropertyValue('--toast-offset-y')).not.toBe('0px'),
    );
    await userEvent.click(toastRoot('c')!.querySelector('button')!, { force: true });
    await waitFor(() => expect(toastRoot('c')).toBe(null));
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['b', 'a']);
  });

  test('the type of a toast is `data-type` on each part', async () => {
    const { manager } = await mountToasts();
    await added(manager, {
      id: 'a',
      type: 'success',
      title: 'Title',
      description: 'Description',
      actionProps: { children: 'Undo' },
    });
    const root = toastRoot('a')!;
    for (const element of [root, root.querySelector('h2'), root.querySelector('p')]) {
      expect(element).toHaveAttribute('data-type', 'success');
    }
    for (const button of root.querySelectorAll('button')) {
      expect(button).toHaveAttribute('data-type', 'success');
    }
  });

  test('promise with the `id` of an open toast updates that toast; an update by the id holds until the result', async () => {
    const { manager } = await mountToasts();
    manager.add({ id: 'save', title: 'Before' });
    let resolve!: (value: string) => void;
    const result = manager.promise(new Promise<string>((done) => (resolve = done)), {
      loading: { id: 'save', title: 'Saving' },
      success: { title: 'Saved' },
      error: 'Failed',
    });
    expect(manager.toasts.value).toHaveLength(1);
    expect(manager.toasts.value[0]).toMatchObject({ id: 'save', title: 'Saving', type: 'loading' });
    manager.update('save', { title: 'Still saving' });
    expect(manager.toasts.value[0]!.title).toBe('Still saving');
    resolve('done');
    await result;
    expect(manager.toasts.value[0]).toMatchObject({ title: 'Saved', type: 'success' });
  });

  test('promise keeps a function in `data` as the value; the error state takes a text or a function of the reason; the loading state takes options', async () => {
    const { manager } = await mountToasts();
    const loading = () => 'loading';
    const success = () => 'done';
    await manager.promise(Promise.resolve('done'), {
      loading: { id: 'a', title: 'Saving', description: 'Wait', data: loading as never },
      success: { title: 'Saved', data: success as never },
      error: 'Failed',
    });
    expect(manager.toasts.value[0]!.data).toBe(success);
    await manager
      .promise(Promise.reject(new Error('Disk full')), {
        loading: { id: 'b', title: 'Saving', description: 'Wait' },
        success: 'Saved',
        error: (error: Error) => error.message,
      })
      .catch(() => {});
    expect(manager.toasts.value[0]).toMatchObject({
      id: 'b',
      type: 'error',
      title: 'Saving',
      description: 'Disk full',
    });
    await manager
      .promise(Promise.reject(new Error('reason')), {
        loading: 'Saving',
        success: 'Saved',
        error: 'Failed',
      })
      .catch(() => {});
    expect(manager.toasts.value[0]).toMatchObject({ type: 'error', description: 'Failed' });
  });

  test('a promise toast that the user closed does not open again when the promise settles', async () => {
    const { manager } = await mountToasts();
    let resolve!: (value: string) => void;
    const result = manager.promise(new Promise<string>((done) => (resolve = done)), {
      loading: { id: 'a', title: 'Saving' },
      success: 'Saved',
      error: 'Failed',
    });
    await waitFor(() => expect(toastRoot('a')).not.toBe(null));
    await userEvent.click(toastRoot('a')!.querySelector('button')!, { force: true });
    expect(manager.toasts.value).toEqual([]);
    resolve('done');
    await result;
    expect(manager.toasts.value).toEqual([]);
  });

  test('a measure of an unchanged height gives no new list', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    await waitFor(() => expect(manager.toasts.value[0]!.height).toBeGreaterThan(0));
    const before = manager.toasts.value;
    toastRoot('a')!.querySelector('h2')!.textContent = 'A';
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await nextTick();
    expect(manager.toasts.value).toBe(before);
  });

  test('each change gives a new object and a new array; a toast that does not change keeps its object; a height counts no update', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    await waitFor(() => expect(manager.toasts.value.every((toast) => toast.height)).toBe(true));
    const before = manager.toasts.value;
    manager.update('b', { title: 'B2' });
    const after = manager.toasts.value;
    expect(after).not.toBe(before);
    expect(after[0]).not.toBe(before[0]);
    expect(after[1]).toBe(before[1]);
    expect(after.map((toast) => toast.updateKey)).toEqual([1, 0]);
  });

  test('close(id) removes the toast and calls its onClose one time; close() closes each toast; an id that is not open does nothing', async () => {
    const { manager } = await mountToasts();
    const log: string[] = [];
    for (const id of ['a', 'b', 'c']) manager.add({ id, onClose: () => log.push(id) });
    manager.close('b');
    manager.close('b');
    manager.close('missing');
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['c', 'a']);
    manager.close();
    expect(manager.toasts.value).toEqual([]);
    expect(log).toEqual(['b', 'c', 'a']);
  });

  test('`limit` makes each toast over it `limited`, and its root inert; a change of the limit holds at once', async () => {
    const provider = reactive<Props>({ limit: 2 });
    const { manager } = await mountToasts({ provider });
    await added(manager, { id: 'a' }, { id: 'b' }, { id: 'c' });
    expect(manager.toasts.value.map((toast) => toast.limited)).toEqual([false, false, true]);
    expect(toastRoot('a')).toHaveAttribute('inert');
    expect(toastRoot('c')).not.toHaveAttribute('inert');
    provider.limit = 3;
    await nextTick();
    expect(manager.toasts.value.map((toast) => toast.limited)).toEqual([false, false, false]);
    expect(toastRoot('a')).not.toHaveAttribute('inert');
  });

  test('an effect that calls a method does not run again when the list changes', async () => {
    const { manager } = await mountToasts();
    let runs = 0;
    const stop = watchEffect(() => {
      runs += 1;
      manager.add({ id: 'effect' });
      manager.update('effect', { title: 'Effect' });
      manager.close('other');
    });
    onTestFinished(stop);
    manager.add({ id: 'later' });
    await nextTick();
    expect(runs).toBe(1);
  });

  test('an effect that calls a method does not run again when the focus comes into the viewport', async () => {
    const { manager } = await mountToasts();
    let runs = 0;
    const stop = watchEffect(() => {
      runs += 1;
      manager.add({ id: 'effect', title: 'Effect', priority: 'high', timeout: 0 });
      manager.update('effect', { title: 'Effect again' });
    });
    onTestFinished(stop);
    await waitFor(() => expect(toastRoot('effect')).not.toBe(null));
    await focusViewport();
    expect(runs).toBe(1);
  });

  test.each(['one', 'all'])('an effect that closes %s ignores root registration', async (which) => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'first', title: 'First' });
    let runs = 0;
    const stop = watchEffect(() => {
      runs += 1;
      manager.close(which === 'one' ? 'first' : undefined);
    });
    onTestFinished(stop);
    await nextTick();
    manager.add({ id: 'next', title: 'Next', priority: 'high', timeout: 0 });
    await flushMicrotasks();
    expect(runs).toBe(1);
    expect(toastRoot('next')).toHaveTextContent('Next');
  });

  test('an effect that changes priority does not subscribe to live rows', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'effect', title: 'Failed' });
    const heard = listenForAnnouncements();
    let runs = 0;
    const stop = watchEffect(() => {
      runs += 1;
      manager.add({ id: 'effect', priority: 'high' });
    });
    onTestFinished(stop);
    await flushMicrotasks();
    expect(heard()).toEqual(['Failed']);
    await focusViewport();
    expect(runs).toBe(1);
  });

  test('promise shows a loading toast and then the toast of the result; a text is the description; `promise` gives the value', async () => {
    const { manager } = await mountToasts();
    let resolve!: (value: string) => void;
    const result = manager.promise(new Promise<string>((done) => (resolve = done)), {
      loading: 'Saving',
      success: (value) => ({ title: `Saved ${value}`, description: 'Done' }),
      error: 'Failed',
    });
    expect(manager.toasts.value[0]).toMatchObject({ type: 'loading', description: 'Saving' });
    resolve('file');
    await expect(result).resolves.toBe('file');
    expect(manager.toasts.value[0]).toMatchObject({
      type: 'success',
      title: 'Saved file',
      description: 'Done',
    });
  });
});

describe('the timers', () => {
  function fakeTimers() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  }

  async function advance(ms: number) {
    vi.advanceTimersByTime(ms);
    await nextTick();
  }

  test('a toast with no timeout closes after 5 s with a provider that has no timeout', async () => {
    const { manager } = await mountToasts();
    fakeTimers();
    manager.add({ id: 'a' });
    await advance(4999);
    expect(manager.toasts.value).toHaveLength(1);
    await advance(2);
    expect(manager.toasts.value).toEqual([]);
  });

  test('a toast closes after its timeout, else the timeout of the provider; `0` and the type `loading` keep it open', async () => {
    const { manager } = await mountToasts({ provider: { timeout: 1000 } });
    fakeTimers();
    manager.add({ id: 'own', timeout: 500 });
    manager.add({ id: 'provider' });
    manager.add({ id: 'zero', timeout: 0 });
    manager.add({ id: 'loading', type: 'loading', timeout: 100 });
    await advance(600);
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['loading', 'zero', 'provider']);
    await advance(500);
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['loading', 'zero']);
  });

  test('a toast that closes at the end of its time calls its `onClose`', async () => {
    const { manager } = await mountToasts();
    fakeTimers();
    const onClose = vi.fn();
    manager.add({ id: 'a', timeout: 1000, onClose });
    await advance(999);
    expect(onClose).not.toHaveBeenCalled();
    await advance(2);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test.each([
    { name: 'with its timeout', again: { timeout: 1000 } },
    { name: 'with no timeout', again: {} },
  ])('an add $name with the id of an open toast starts its full time again', async ({ again }) => {
    const { manager } = await mountToasts();
    fakeTimers();
    manager.add({ id: 'save', title: 'Saving', timeout: 1000 });
    await advance(900);
    expect(manager.add({ id: 'save', title: 'Saved', ...again })).toBe('save');
    await advance(200);
    expect(manager.toasts.value).toHaveLength(1);
    expect(manager.toasts.value[0]!.title).toBe('Saved');
    await advance(800);
    expect(manager.toasts.value).toEqual([]);
  });

  test('an update of the timeout from 0 starts the timer, and a second update with the same timeout starts the full time again', async () => {
    const { manager } = await mountToasts();
    fakeTimers();
    manager.add({ id: 'a', timeout: 0 });
    await advance(5000);
    manager.update('a', { timeout: 1000 });
    await advance(900);
    manager.update('a', { timeout: 1000 });
    await advance(200);
    expect(manager.toasts.value).toHaveLength(1);
    await advance(800);
    expect(manager.toasts.value).toEqual([]);
  });

  test('a loading toast that two updates change before a render closes after the timeout of the first update', async () => {
    const { manager } = await mountToasts();
    fakeTimers();
    manager.add({ id: 'a', type: 'loading', title: 'Loading' });
    manager.update('a', { type: 'success', timeout: 1000 });
    manager.update('a', { title: 'New' });
    await advance(999);
    expect(manager.toasts.value[0]!.title).toBe('New');
    await advance(2);
    expect(manager.toasts.value).toEqual([]);
  });

  test.each([
    { name: 'a success with no timeout', provider: {}, settle: 'resolve', state: {}, closes: 5000 },
    { name: 'an error with no timeout', provider: {}, settle: 'reject', state: {}, closes: 5000 },
    {
      name: 'a success with its timeout',
      provider: {},
      settle: 'resolve',
      state: { timeout: 2000 },
      closes: 2000,
    },
    {
      name: 'an error with its timeout',
      provider: {},
      settle: 'reject',
      state: { timeout: 3000 },
      closes: 3000,
    },
    {
      name: 'the timeout of the provider',
      provider: { timeout: 1000 },
      settle: 'resolve',
      state: {},
      closes: 1000,
    },
    {
      name: 'a loading state with the timeout 0',
      provider: {},
      settle: 'resolve',
      state: {},
      loading: { timeout: 0 },
      closes: 5000,
    },
    {
      name: 'a success with the timeout 0',
      provider: {},
      settle: 'resolve',
      state: { timeout: 0 },
      closes: null,
    },
  ])(
    'promise: the toast of $name closes after the time of that state',
    async ({ provider, settle, state, loading, closes }) => {
      const { manager } = await mountToasts({ provider });
      fakeTimers();
      let resolve!: (value: string) => void;
      let reject!: (reason: Error) => void;
      const result = manager.promise(
        new Promise<string>((done, fail) => {
          resolve = done;
          reject = fail;
        }),
        {
          loading: { description: 'Loading', ...loading },
          success: { description: 'Success', ...state },
          error: { description: 'Error', ...state },
        },
      );
      await advance(1000);
      expect(manager.toasts.value[0]!.description).toBe('Loading');
      if (settle === 'resolve') resolve('done');
      else reject(new Error('reason'));
      await result.catch(() => {});
      expect(manager.toasts.value[0]!.description).toBe(settle === 'resolve' ? 'Success' : 'Error');
      await advance((closes ?? 10000) - 1);
      expect(manager.toasts.value).toHaveLength(1);
      await advance(2);
      expect(manager.toasts.value).toHaveLength(closes === null ? 1 : 0);
    },
  );

  test('the hover of the viewport stops the timers with the time that is left; a toast that comes in the hover waits', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    fakeTimers();
    // A command of `vitest/browser` moves the fake clock while it runs, so the times are long.
    manager.update('a', { timeout: 10000 });
    await advance(4000);
    await userEvent.hover(toastRoot('a')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    manager.add({ id: 'b', title: 'B', timeout: 2000 });
    await advance(20000);
    expect(manager.toasts.value).toHaveLength(2);
    await userEvent.pointer({ coords: { x: 0, y: 0 } });
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    await advance(2500);
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['a']);
    await advance(6000);
    expect(manager.toasts.value).toEqual([]);
  });

  test('an update starts the full time again with a `timeout` key or at the end of the loading state; another update leaves the timer', async () => {
    const { manager } = await mountToasts();
    fakeTimers();
    manager.add({ id: 'a', timeout: 1000 });
    manager.add({ id: 'b', type: 'loading' });
    await advance(600);
    manager.update('a', { title: 'Other' });
    await advance(500);
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['b']);
    manager.add({ id: 'a', timeout: 1000 });
    await advance(600);
    manager.update('a', { timeout: 1000 });
    manager.update('b', { type: 'success', timeout: 1000 });
    await advance(600);
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['a', 'b']);
    await advance(500);
    expect(manager.toasts.value).toEqual([]);
  });

  test('a keyboard focus in the viewport stops the timers; a press with the mouse does not', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    await userEvent.click(toastRoot('a')!, { position: { x: 2, y: 2 } });
    await userEvent.pointer({ coords: { x: 0, y: 0 } });
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    expect(toastRoot('a')!.contains(document.activeElement)).toBe(true);
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('a'));
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    fakeTimers();
    manager.update('a', { timeout: 100 });
    await advance(500);
    expect(manager.toasts.value).toHaveLength(1);
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(byId('toast-before'));
    await advance(150);
    expect(manager.toasts.value).toEqual([]);
  });

  test('a `blur` of the window stops the timers, and its `focus` starts them; BUG-6174: the focus that goes into a frame of the page keeps them', async () => {
    const { manager } = await mountToasts();
    const frame = document.body.appendChild(document.createElement('iframe'));
    frame.title = 'Frame';
    frame.srcdoc = '<button id="inner">Inner</button>';
    onTestFinished(() => frame.remove());
    await new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
    await added(manager, { id: 'a', title: 'A' });
    window.dispatchEvent(new FocusEvent('blur'));
    manager.update('a', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
    window.dispatchEvent(new FocusEvent('focus'));
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
    await added(manager, { id: 'b', title: 'B' });
    byId('toast-before').focus();
    frame.contentDocument!.getElementById('inner')!.focus();
    manager.update('b', { timeout: 100 });
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('BUG-6174: a hidden page stops the timers; VUE-76: a page that is hidden at the mount starts with them stopped', async () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    onTestFinished(() => visibility.mockRestore());
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    manager.update('a', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
    await added(manager, { id: 'b', title: 'B' });
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    manager.update('b', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
  });

  test.skipIf(server.browser !== 'chromium')(
    'a touch outside the viewport ends the hover and the focus state',
    async () => {
      const { touchDrag } = await import('../../test/pointer');
      const { manager } = await mountToasts();
      await added(manager, { id: 'a', title: 'A' });
      const rect = toastRoot('a')!.getBoundingClientRect();
      await touchDrag(
        { x: rect.left + 4, y: rect.top + 4 },
        { x: rect.left + 4, y: rect.top + 4 },
        0,
      );
      await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
      // A touch that scrolls the page sends no `mouseleave` (test/measurements/toast.test.ts).
      const page = document.body.appendChild(document.createElement('div'));
      page.style.height = '3000px';
      onTestFinished(() => page.remove());
      const outside = byId('toast-before').getBoundingClientRect();
      const start = { x: outside.left + 2, y: outside.top + 2 };
      await touchDrag(start, { x: start.x, y: start.y - 100 }, 10);
      await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    },
  );
});

describe('enter and leave', () => {
  const LEAVE = '.toast-leave-active { transition: opacity 200ms } .toast-leave-to { opacity: 0 }';

  test('a root in a <TransitionGroup> gets the leave classes at a close, and `onRemove` comes after the leave', async () => {
    style(LEAVE);
    const { manager } = await mountToasts();
    const log: string[] = [];
    await added(manager, {
      id: 'a',
      title: 'A',
      onClose: () => log.push('close'),
      onRemove: () => log.push('remove'),
    });
    const root = toastRoot('a')!;
    manager.close('a');
    await nextTick();
    expect(root.className).toContain('toast-leave-active');
    expect(manager.toasts.value).toEqual([]);
    expect(log).toEqual(['close']);
    await waitFor(() => expect(log).toEqual(['close', 'remove']));
    expect(root.isConnected).toBe(false);
  });

  test('with no transition, `onRemove` comes when the element is gone', async () => {
    const { manager } = await mountToasts();
    const onRemove = vi.fn();
    await added(manager, { id: 'a', onRemove });
    manager.close('a');
    await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1));
    expect(toastRoot('a')).toBe(null);
  });

  test('an add with the id of a toast in its leave makes a new toast: one element, with no class at the end; the old toast gets no `onRemove`', async () => {
    style(
      `${LEAVE} .toast-enter-active { transition: opacity 200ms } .toast-enter-from { opacity: 0 }`,
    );
    const { manager } = await mountToasts();
    const onRemove = vi.fn();
    await added(manager, { id: 'a', title: 'A', onRemove });
    await wait(250);
    manager.close('a');
    await nextTick();
    manager.add({ id: 'a', title: 'Again', timeout: 0 });
    await nextTick();
    await wait(300);
    const roots = document.querySelectorAll('[data-id="a"]');
    expect(roots).toHaveLength(1);
    expect(roots[0]!.className).toBe('');
    expect(roots[0]).toHaveTextContent('Again');
    expect(onRemove).not.toHaveBeenCalled();
  });

  test('with JavaScript hooks, `onRemove` and the end of the held leave come after `done`', async () => {
    let finish!: () => void;
    const { manager } = await mountToasts({
      list: {
        group: { css: false, onLeave: (_: Element, done: () => void) => (finish = done) },
      },
    });
    const onRemove = vi.fn();
    await added(manager, { id: 'a', onRemove });
    manager.close('a');
    await wait(100);
    expect(onRemove).not.toHaveBeenCalled();
    expect(toastRoot('a')).not.toBe(null);
    finish();
    await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1));
  });

  describe('a toast in its leave takes no focus', () => {
    // The leave lasts until the case ends it, so the toast stays in its leave at each key.
    const LONG_LEAVE =
      '.toast-leave-active { transition: opacity 100s } .toast-leave-to { opacity: 0 }';

    test.each([
      { name: 'with no F6', f6: false },
      { name: 'after F6', f6: true },
    ])(
      'Tab right after a close skips a toast in its leave, which keeps its leave and announces nothing, $name',
      async ({ f6 }) => {
        style(LONG_LEAVE);
        const { manager } = await mountToasts({ inPlace: true });
        const onRemove = vi.fn();
        await addedWithAction(manager, { id: 'a', onRemove });
        const leaving = toastRoot('a')!;
        byId('toast-before').focus();
        if (f6) await pressF6();
        await userEvent.keyboard('{Tab}{Tab}');
        expect(document.activeElement).toHaveTextContent('Undo');
        const stopListening = listenForAnnouncements();
        await userEvent.keyboard('{Enter}');
        expect(document.activeElement).toBe(byId('toast-before'));
        await userEvent.keyboard('{Tab}');
        expect(leaving.isConnected).toBe(true);
        expect(document.activeElement).toBe(byId('toast-after'));
        expect(leaving).toBeVisible();
        expect(leaving.className).toContain('toast-leave-active');
        expect(onRemove).not.toHaveBeenCalled();
        await finishAnimations(leaving);
        await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1));
        expect(leaving.isConnected).toBe(false);
        expect(stopListening()).toEqual([]);
      },
    );

    test('Shift+Tab from another toast skips a toast in its leave', async () => {
      style(LONG_LEAVE);
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' }, { id: 'b' });
      const leaving = toastRoot('b')!;
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}{Tab}');
      expect(leaving.contains(document.activeElement)).toBe(true);
      await userEvent.keyboard('{Enter}');
      expect(document.activeElement).toBe(toastRoot('a'));
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(leaving.isConnected).toBe(true);
      expect(document.activeElement).toBe(byId('toast-before'));
      await finishAnimations(leaving);
      await waitFor(() => expect(leaving.isConnected).toBe(false));
    });

    test.each([
      {
        name: 'the root mounts again at an update',
        list: { keyedByUpdate: true },
        unmount: (manager: Manager) => manager.update('a', { title: 'Again' }),
        next: (leaving: Element) =>
          [...document.querySelectorAll('[data-id="a"]')].find((root) => root !== leaving),
      },
      {
        name: 'the list removes the root',
        list: { withoutRoots: false },
        unmount: (_: Manager, list: Props) => (list.withoutRoots = true),
        next: () => byId('toast-after'),
      },
    ])(
      'Tab skips a root in its leave while its toast stays open, when $name',
      async ({ list: props, unmount, next }) => {
        style(LONG_LEAVE);
        const list = reactive<Props>({ ...props });
        const { manager } = await mountToasts({ inPlace: true, list });
        await addedWithAction(manager, { id: 'a' });
        const leaving = toastRoot('a')!;
        unmount(manager, list);
        await waitFor(() => expect(leaving.className).toContain('toast-leave-active'));
        byId('toast-before').focus();
        await userEvent.keyboard('{Tab}');
        expect(leaving.isConnected).toBe(true);
        expect(manager.toasts.value).toHaveLength(1);
        expect(document.activeElement).toBe(next(leaving));
        await finishAnimations(leaving);
        await waitFor(() => expect(leaving.isConnected).toBe(false));
      },
    );
  });
});

describe('the stack', () => {
  test('writes the index, the offset, the natural height of each toast and the height of the front toast; a toast behind has `data-behind`', async () => {
    // A style that gives each toast the height of the front toast changes no measure.
    style('[data-id] { height: var(--toast-frontmost-height, 10px) }');
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B', description: 'More' });
    const front = toastRoot('b')!;
    const back = toastRoot('a')!;
    await waitFor(() => expect(manager.toasts.value[1]!.height).toBeGreaterThan(0));
    const [frontHeight, backHeight] = manager.toasts.value.map((toast) => `${toast.height}px`);
    expect(frontHeight).not.toBe(backHeight);
    expect(back.style.getPropertyValue('--toast-offset-y')).toBe(frontHeight);
    expect(front.style.getPropertyValue('--toast-index')).toBe('0');
    expect(back.style.getPropertyValue('--toast-index')).toBe('1');
    expect(front.style.getPropertyValue('--toast-offset-y')).toBe('0px');
    expect(front.style.getPropertyValue('--toast-height')).toBe(frontHeight);
    expect(back.style.getPropertyValue('--toast-height')).toBe(backHeight);
    expect(viewport().style.getPropertyValue('--toast-frontmost-height')).toBe(frontHeight);
    expect(back.querySelector('[data-testid="content"]')).toHaveAttribute('data-behind');
    expect(front.querySelector('[data-testid="content"]')).not.toHaveAttribute('data-behind');
    manager.close('b');
    await nextTick();
    expect(back.style.getPropertyValue('--toast-index')).toBe('0');
    expect(back.style.getPropertyValue('--toast-offset-y')).toBe('0px');
  });

  test('measures the natural height again when the content changes, also in a root with a fixed height', async () => {
    style(
      '[data-id] { height: 20px; overflow: hidden } [data-id] [data-testid="content"] { height: 100% }',
    );
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', description: 'Short' });
    await waitFor(() => expect(manager.toasts.value[0]!.height).toBeGreaterThan(0));
    // The resize observer measures once after its start.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const first = manager.toasts.value[0]!.height!;
    manager.update('a', { description: 'A longer text\nthat wraps on more lines '.repeat(20) });
    await waitFor(() => expect(manager.toasts.value[0]!.height).toBeGreaterThan(first));
    expect(manager.toasts.value[0]!.updateKey).toBe(1);
  });

  test('a front toast whose content grows after it opens gives no resize loop error when a toast behind follows `--toast-frontmost-height`', async () => {
    style(
      '[data-id] { position: absolute; top: 0; width: 200px; height: var(--toast-frontmost-height, var(--toast-height)); }' +
        '[data-id="a"] [data-testid="content"] { height: 100%; }',
    );
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'Back' }, { id: 'b', title: 'Front' });
    await waitFor(() => expect(manager.toasts.value[0]!.height).toBeGreaterThan(0));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const errors: string[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.message);
    window.addEventListener('error', onError);
    onTestFinished(() => window.removeEventListener('error', onError));

    const first = manager.toasts.value[0]!.height!;
    const frontContent = toastRoot('b')!.querySelector<HTMLElement>('[data-testid="content"]')!;
    frontContent.style.paddingBottom = '30px';
    await waitFor(() => expect(manager.toasts.value[0]!.height).toBe(first + 30));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(errors).toEqual([]);
    expect(viewport().style.getPropertyValue('--toast-frontmost-height')).toBe(`${first + 30}px`);
  });
});

describe('the roots', () => {
  test('a root that mounts again registers again: it measures its height, and Tab after F6 focuses it', async () => {
    const list = reactive<Props>({ withoutRoots: false });
    const { manager } = await mountToasts({ list });
    await added(manager, { id: 'a', title: 'A' });
    const first = toastRoot('a')!;
    await waitFor(() => expect(first.style.getPropertyValue('--toast-height')).not.toBe(''));
    const height = parseFloat(first.style.getPropertyValue('--toast-height'));
    list.withoutRoots = true;
    await waitFor(() => expect(toastRoot('a')).toBe(null));
    list.withoutRoots = false;
    list.titleText = 'A much longer title\nthat wraps on more lines '.repeat(10);
    await waitFor(() => expect(toastRoot('a')).not.toBe(null));
    const again = toastRoot('a')!;
    expect(again).not.toBe(first);
    await waitFor(() =>
      expect(parseFloat(again.style.getPropertyValue('--toast-height'))).toBeGreaterThan(height),
    );
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(again);
  });

  test('an add with the id of a toast in its leave puts the new toast in front, measured and not behind; the other toast stays behind it', async () => {
    style('.toast-leave-active { transition: opacity 300ms } .toast-leave-to { opacity: 0 }');
    const { manager } = await mountToasts();
    await added(manager, { id: 't1', title: 'One' }, { id: 't2', title: 'Two' });
    const leaving = toastRoot('t1')!;
    manager.close('t1');
    await nextTick();
    manager.add({ id: 't1', title: 'One again', timeout: 0 });
    await waitFor(() => expect(leaving.isConnected).toBe(false));
    const again = toastRoot('t1')!;
    await waitFor(() => expect(again.style.getPropertyValue('--toast-height')).not.toBe(''));
    expect(again.style.getPropertyValue('--toast-index')).toBe('0');
    expect(again.querySelector('[data-testid="content"]')).not.toHaveAttribute('data-behind');
    expect(toastRoot('t2')!.style.getPropertyValue('--toast-index')).toBe('1');
    expect(toastRoot('t2')!.querySelector('[data-testid="content"]')).toHaveAttribute(
      'data-behind',
    );
  });

  test('the content has `data-expanded` while the pointer is on the viewport', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    const content = toastRoot('a')!.querySelector('[data-testid="content"]')!;
    expect(content).not.toHaveAttribute('data-expanded');
    await userEvent.hover(toastRoot('a')!);
    await waitFor(() => expect(content).toHaveAttribute('data-expanded'));
  });
});

describe('hover, focus and the window', () => {
  test('the stack stays expanded from a close under the pointer to the end of the leave', async () => {
    // The leave lasts until the case ends it, so the pointer leaves the stack during the leave.
    style('.toast-leave-active { transition: opacity 100s } .toast-leave-to { opacity: 0 }');
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    await userEvent.hover(toastRoot('b')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    const leaving = toastRoot('b')!;
    manager.close('b');
    await userEvent.pointer({ coords: { x: 0, y: 0 } });
    expect(leaving.isConnected).toBe(true);
    expect(viewport()).toHaveAttribute('data-expanded');
    await finishAnimations(leaving);
    await waitFor(() => expect(leaving.isConnected).toBe(false));
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
  });

  test('a blur of the window while the leave holds the end of the hover does not keep the stack expanded after the leave', async () => {
    style('.toast-leave-active { transition: opacity 300ms } .toast-leave-to { opacity: 0 }');
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    await userEvent.hover(toastRoot('b')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    const leaving = toastRoot('b')!;
    manager.close('b');
    await userEvent.pointer({ coords: { x: 0, y: 0 } });
    window.dispatchEvent(new FocusEvent('blur'));
    expect(viewport()).toHaveAttribute('data-expanded');
    await waitFor(() => expect(leaving.isConnected).toBe(false));
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    window.dispatchEvent(new FocusEvent('focus'));
  });

  test('the hover ends when the toast under the pointer leaves the document', async () => {
    // As in the demos, the viewport has no height, the toasts are absolute, and a toast leaves with
    // a transition. The older toast is the lower one, so no toast is under the pointer after its
    // close. The pointer rests on the root itself, not on its content.
    style(
      '[data-testid="viewport"] { position: fixed; top: 200px; left: 200px; width: 200px; height: 0 } [data-id] { position: absolute; left: 0; width: 200px; padding: 10px } [data-id="a"] { top: 400px } [data-id="b"] { top: 0 } .toast-leave-active { transition: opacity 100ms } .toast-leave-to { opacity: 0 }',
    );
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    await userEvent.hover(toastRoot('a')!, { position: { x: 2, y: 2 } });
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    const leaving = toastRoot('a')!;
    manager.close('a');
    await waitFor(() => expect(leaving.isConnected).toBe(false));
    // The pointer rests.
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
  });

  // Older versions of WebKit send no `mouseleave` when the toast under the pointer leaves the
  // document, only a `mouseover` outside (test/measurements/toast.test.ts).
  test('the hover ends at a `mouseover` outside the viewport with no `mouseleave`', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    await userEvent.hover(toastRoot('a')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    document.body.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
  });

  test.each(['a blur of the window', 'a keyboard focus in a toast'])(
    'the timers run in a new viewport after the old one unmounts with %s',
    async (state) => {
      const list = reactive<Props>({ withoutViewport: false });
      const { manager } = await mountToasts({ list });
      await added(manager, { id: 'a', title: 'A' });
      if (state === 'a blur of the window') {
        window.dispatchEvent(new FocusEvent('blur'));
      } else {
        byId('toast-before').focus();
        await pressF6();
        await userEvent.keyboard('{Tab}');
        expect(document.activeElement).toBe(toastRoot('a'));
      }
      list.withoutViewport = true;
      await waitFor(() => expect(toastRoot('a')).toBe(null));
      list.withoutViewport = false;
      await waitFor(() => expect(toastRoot('a')).not.toBe(null));
      manager.update('a', { timeout: 100 });
      await waitFor(() => expect(toastRoot('a')).toBe(null));
    },
  );

  test('the hover ends when the last toast closes, also while the toast leaves under the pointer', async () => {
    style('.toast-leave-active { transition: opacity 300ms } .toast-leave-to { opacity: 0 }');
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    await userEvent.hover(toastRoot('a')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    const leaving = toastRoot('a')!;
    manager.close('a');
    await nextTick();
    expect(leaving.isConnected).toBe(true);
    expect(viewport()).not.toHaveAttribute('data-expanded');
  });
});

describe('the keys', () => {
  test('F6 moves the focus to the viewport; F6 in it returns the focus to its origin', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    expect(document.activeElement).toBe(viewport());
    expect(viewport().matches(':focus-visible')).toBe(true);
    expect(viewport()).toHaveAccessibleName('Notifications');
    await pressF6();
    expect(document.activeElement).toBe(byId('toast-before'));
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('a'));
    await pressF6();
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test.each(['updateKey', 'root tag', 'action', 'root', 'viewport'])(
    'keyboard focus survives replacement or removal of the %s',
    async (part) => {
      const list = reactive({
        keyedByUpdate: part === 'updateKey',
        group: { css: false },
        root: { as: 'div' },
        withoutRoots: false,
        withoutViewport: false,
      });
      const { manager } = await mountToasts({ list });
      await addedWithAction(manager, { id: 'other' }, { id: 'file' });
      await focusViewport();
      await userEvent.keyboard('{Tab}');
      const root = toastRoot('file')!;
      expect(document.activeElement).toBe(root);
      if (part === 'action') {
        await userEvent.keyboard('{Tab}');
        expect(document.activeElement).toBe(root.querySelector('button'));
        manager.update('file', { actionProps: undefined });
      } else if (part === 'updateKey') manager.add({ id: 'file' });
      else if (part === 'root tag') list.root.as = 'section';
      else if (part === 'root') list.withoutRoots = true;
      else list.withoutViewport = true;
      await flushMicrotasks();
      if (part !== 'viewport') {
        if (part === 'updateKey' || part === 'root tag') expect(toastRoot('file')).not.toBe(root);
        expect(document.activeElement).toBe(part === 'root' ? viewport() : toastRoot('file'));
        expect(viewport()).toHaveAttribute('data-expanded');
        await pressF6();
      }
      expect(document.activeElement).toBe(byId('toast-before'));
    },
  );

  test.each(['hidden', 'disabled'] as const)(
    'a focused action that becomes %s returns focus to the toast and keeps its timer paused',
    async (state) => {
      const { manager } = await mountToasts();
      await addedWithAction(manager, { id: 'file' });
      await focusViewport();
      await userEvent.keyboard('{Tab}{Tab}');
      const root = toastRoot('file')!;
      const action = root.querySelector('button')!;
      expect(document.activeElement).toBe(action);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      manager.update('file', { timeout: 150 });
      await nextTick();
      action[state] = true;
      await flushMicrotasks();
      expect(document.activeElement).toBe(root);
      vi.advanceTimersByTime(300);
      expect(manager.toasts.value).toHaveLength(1);
      root.dispatchEvent(f6Event());
      expect(document.activeElement).toBe(byId('toast-before'));
      vi.advanceTimersByTime(150);
      expect(manager.toasts.value).toHaveLength(0);
    },
  );

  test('F6 does nothing with no toast, or when a listener prevented it', async () => {
    const f6 = () => byId('toast-before').dispatchEvent(f6Event());
    const { manager } = await mountToasts();
    byId('toast-before').focus();
    f6();
    expect(document.activeElement).toBe(byId('toast-before'));
    await added(manager, { id: 'a', title: 'A' });
    const prevent = (event: KeyboardEvent) => event.preventDefault();
    document.addEventListener('keydown', prevent);
    onTestFinished(() => document.removeEventListener('keydown', prevent));
    f6();
    expect(document.activeElement).toBe(byId('toast-before'));
    document.removeEventListener('keydown', prevent);
    f6();
    expect(document.activeElement).toBe(viewport());
  });

  test('F6 in a toast with no origin stays with the browser: no listener of the window takes the focus', async () => {
    const { manager } = await mountToasts({ inPlace: true });
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('a'));
    expect(toastRoot('a')!.dispatchEvent(f6Event())).toBe(true);
    expect(document.activeElement).toBe(toastRoot('a'));
  });

  test('F6 in a toast that got the focus with no F6, after an earlier visit with F6, stays with the browser', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(byId('toast-before'));
    toastRoot('a')!.focus();
    expect(toastRoot('a')!.dispatchEvent(f6Event())).toBe(true);
    expect(document.activeElement).toBe(toastRoot('a'));
  });

  test.each([
    { name: 'removed', change: (element: HTMLInputElement) => element.remove() },
    { name: 'hidden', change: (element: HTMLInputElement) => (element.hidden = true) },
    { name: 'disabled', change: (element: HTMLInputElement) => (element.disabled = true) },
    { name: 'inert', change: (element: HTMLInputElement) => (element.inert = true) },
  ])('F6 in the viewport stays with the browser when its origin is $name', async ({ change }) => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    const origin = document.body.appendChild(document.createElement('input'));
    origin.setAttribute('aria-label', 'Origin');
    onTestFinished(() => origin.remove());
    origin.focus();
    await pressF6();
    expect(document.activeElement).toBe(viewport());
    change(origin);
    expect(viewport().dispatchEvent(f6Event())).toBe(true);
    expect(document.activeElement).toBe(viewport());
  });

  test.each([
    {
      name: 'prevents',
      listener: (event: KeyboardEvent) => event.preventDefault(),
      press: pressF6,
    },
    {
      name: 'stops',
      listener: (event: KeyboardEvent) => event.stopPropagation(),
      press: () => viewport().dispatchEvent(f6Event()),
    },
  ])(
    'a capture listener on the viewport that $name F6 keeps the focus in the viewport',
    async ({ listener, press }) => {
      const { manager } = await mountToasts({
        list: { viewport: { onKeydownCapture: listener } },
      });
      await added(manager, { id: 'a', title: 'A' });
      byId('toast-before').focus();
      await pressF6();
      expect(document.activeElement).toBe(viewport());
      await press();
      expect(document.activeElement).toBe(viewport());
    },
  );

  test('a focus listener of the viewport that moves the focus to a toast keeps the origin: Shift+Tab on the toast returns the focus to it', async () => {
    const { manager } = await mountToasts({
      list: {
        viewport: {
          onFocus: (event: FocusEvent) => {
            if (event.target === event.currentTarget) toastRoot('a')?.focus();
          },
        },
      },
    });
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    expect(document.activeElement).toBe(toastRoot('a'));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('a focus listener of the viewport that closes each toast returns the focus to the origin of F6', async () => {
    const { manager } = await mountToasts({
      list: { viewport: { onFocus: () => manager.close() } },
    });
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    expect(manager.toasts.value).toEqual([]);
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('Tab from the viewport goes to the first toast that is not inert; Shift+Tab on the first toast and Tab after the last return the focus to the origin', async () => {
    const { manager } = await mountToasts({
      provider: { limit: 2 },
      list: { close: { as: 'span' } },
    });
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' });
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('c'));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(byId('toast-before'));
    await pressF6();
    await userEvent.keyboard('{Tab}{Tab}{Tab}{Tab}');
    expect(document.activeElement).toBe(toastRoot('b')!.querySelector('[role="button"]'));
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('Shift+Tab on the viewport returns the focus to the origin; with no origin the browser keeps the key', async () => {
    const { manager } = await mountToasts({ inPlace: true });
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-after').focus();
    await pressF6();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(byId('toast-after'));
    viewport().focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('a return to <body> as the origin takes the focus out of the viewport', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    (document.activeElement as HTMLElement | null)?.blur();
    await pressF6();
    expect(document.activeElement).toBe(viewport());
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('a'));
    await pressF6();
    expect(document.activeElement).toBe(document.body);
  });

  test('VUE-232: while a toast of high priority has no tab stop, the viewport has one: Tab moves the focus to the first toast, Shift+Tab from after the viewport to the last, and F6 keeps it on the viewport', async () => {
    const { manager } = await mountToasts({ inPlace: true });
    await added(
      manager,
      { id: 'a', title: 'A', priority: 'high' },
      { id: 'b', title: 'B', priority: 'high' },
    );
    expect(viewport()).toHaveAttribute('tabindex', '0');
    byId('toast-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('b'));
    expect(toastRoot('b')!.matches(':focus-visible')).toBe(true);
    await waitFor(() => expect(viewport()).toHaveAttribute('tabindex', '-1'));
    byId('toast-after').focus();
    await waitFor(() => expect(viewport()).toHaveAttribute('tabindex', '0'));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(toastRoot('a'));
    byId('toast-before').focus();
    await waitFor(() => expect(viewport()).toHaveAttribute('tabindex', '0'));
    await pressF6();
    expect(document.activeElement).toBe(viewport());
  });

  test('a press on the viewport gives the focus to it and to no toast of high priority; Shift+Tab from a pressed toast stops on the viewport', async () => {
    // A press on a child of the root would start Shift+Tab from the child in WebKit.
    style('[data-testid="viewport"], [data-id] { padding: 40px }');
    const { manager } = await mountToasts({ inPlace: true });
    await added(manager, { id: 'a', title: 'A', priority: 'high' }, { id: 'b', title: 'B' });
    await userEvent.click(viewport(), { position: { x: 5, y: 5 } });
    expect(document.activeElement).toBe(viewport());
    expect(toastRoot('a')).not.toHaveAttribute('aria-hidden');
    await userEvent.click(toastRoot('b')!, { position: { x: 5, y: 5 } });
    expect(document.activeElement).toBe(toastRoot('b'));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(viewport());
  });

  test('VUE-232: Tab after a press on a toast of high priority reaches its Action and its Close', async () => {
    style('[data-id] { padding: 40px }');
    const { manager } = await mountToasts({ inPlace: true });
    await added(manager, {
      id: 'a',
      title: 'A',
      priority: 'high',
      actionProps: { children: 'Undo' },
    });
    const root = toastRoot('a')!;
    const [action, close] = root.querySelectorAll('button');
    expect(root).not.toHaveAttribute('aria-hidden');
    await userEvent.click(root, { position: { x: 5, y: 5 } });
    expect(document.activeElement).toBe(root);
    expect(root).not.toHaveAttribute('aria-hidden');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(action);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(close);
  });

  test('VUE-232: after F6, a focus of the viewport that comes from no element, as at the return of the window focus, stays on the viewport', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A', priority: 'high' });
    byId('toast-before').focus();
    await pressF6();
    expect(document.activeElement).toBe(viewport());
    viewport().blur();
    await waitFor(() => expect(viewport()).toHaveAttribute('tabindex', '0'));
    viewport().focus();
    expect(document.activeElement).toBe(viewport());
    expect(viewport().matches(':focus-visible')).toBe(true);
  });

  describe('a focus of the viewport from no element', () => {
    const high = [
      { id: 'last', title: 'Last', priority: 'high' },
      { id: 'first', title: 'First', priority: 'high' },
    ] as const;

    const press = (key: 'Tab' | 'Shift+Tab') =>
      userEvent.keyboard(key === 'Tab' ? '{Tab}' : '{Shift>}{Tab}{/Shift}');

    /**
     * Presses the key to enter a page with the toasts, which has a button beside the viewport or no
     * other tab stop. The page is a frame, so it gets no `keydown`. A page also gets none when the
     * address bar of the browser has the focus.
     */
    async function enterPage(key: 'Tab' | 'Shift+Tab', button: 'before' | 'after' | null) {
      const outside = document.body.appendChild(document.createElement('button'));
      const frame = document.body.appendChild(document.createElement('iframe'));
      outside.textContent = 'Outside';
      frame.title = 'Page';
      const page = frame.contentWindow!;
      const onKeydown = vi.fn((event: KeyboardEvent) => event.stopImmediatePropagation());
      page.addEventListener('keydown', onKeydown, true);
      window.addEventListener('keydown', onKeydown, true);
      onTestFinished(() => {
        window.removeEventListener('keydown', onKeydown, true);
        outside.remove();
        frame.remove();
      });
      const doc = page.document;
      const { manager } = await mountToasts({ portal: { to: doc.body } });
      const region = doc.querySelector<HTMLElement>('[data-testid="viewport"]')!;
      if (button) {
        const stop = doc.createElement('button');
        stop.textContent = 'Stop';
        region[button](stop);
      }
      for (const toast of high) manager.add({ timeout: 0, ...toast });
      await waitFor(() => expect(region.querySelectorAll('[data-id]')).toHaveLength(2));
      // The inputs of the fixture come after the frame.
      (key === 'Tab' ? outside : byId('toast-before')).focus();
      await press(key);
      expect(onKeydown.mock.calls.filter(([event]) => event.view === page)).toEqual([]);
      return { region, active: doc.activeElement };
    }

    test.each([
      { key: 'Shift+Tab', button: 'before', reached: 'last' },
      { key: 'Tab', button: 'after', reached: 'first' },
    ] as const)(
      '$key from outside the page to the viewport moves the focus to the $reached toast',
      async ({ key, button, reached }) => {
        const { region, active } = await enterPage(key, button);
        expect(active).toBe(region.querySelector(`[data-id="${reached}"]`));
      },
    );

    test.each(['Shift+Tab', 'Tab'] as const)(
      '%s from outside a page with no other tab stop keeps the focus on the viewport',
      async (key) => {
        const { region, active } = await enterPage(key, null);
        expect(active).toBe(region);
      },
    );

    test('the focus that the window gets back stays on the viewport', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await added(manager, ...high);
      byId('toast-after').remove();
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}');
      viewport().focus();
      expect(viewport().matches(':focus-visible')).toBe(true);
      // Chromium and Firefox send these events, and the viewport stays the active element
      // (test/measurements/tooltip.test.ts).
      viewport().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      window.dispatchEvent(new FocusEvent('blur'));
      await waitFor(() => expect(viewport()).toHaveAttribute('tabindex', '0'));
      window.dispatchEvent(new FocusEvent('focus'));
      viewport().dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(document.activeElement).toBe(viewport());
    });

    test.each([
      { key: 'Shift+Tab', place: 'after', reached: 'last' },
      { key: 'Tab', place: 'before', reached: 'first' },
    ] as const)(
      '$key from a frame $place the viewport moves the focus to the $reached toast',
      async ({ key, place, reached }) => {
        const { manager } = await mountToasts({ inPlace: true });
        await added(manager, ...high);
        const frame = document.createElement('iframe');
        frame.title = 'Frame';
        byId(`toast-${place}`).replaceWith(frame);
        const button = frame.contentDocument!.createElement('button');
        button.textContent = 'In';
        frame.contentDocument!.body.append(button);
        button.focus();
        // Firefox gives the frame as the active element one task after the `blur` of the window.
        await wait(0);
        await press(key);
        expect(document.activeElement).toBe(toastRoot(reached));
      },
    );

    test.each([
      { key: 'Shift+Tab', place: 'after', reached: 'last' },
      { key: 'Tab', place: 'before', reached: 'first' },
    ] as const)(
      '$key after a press on plain text $place the viewport moves the focus to the $reached toast',
      async ({ key, place, reached }) => {
        const { manager } = await mountToasts({ inPlace: true });
        await added(manager, ...high);
        const text = document.createElement('p');
        text.textContent = 'Text';
        viewport()[place](text);
        await userEvent.click(text);
        expect(document.activeElement).toBe(document.body);
        await press(key);
        expect(document.activeElement).toBe(toastRoot(reached));
      },
    );
  });

  test('VUE-127: Escape in a toast closes it, and a popup under it gets no Escape', async () => {
    const log: string[] = [];
    mount(PopoverParts, {
      root: {
        open: true,
        onOpenChange: (_: boolean, details: { reason: string }) => log.push(details.reason),
      },
    });
    // The popup takes the focus after its first placement.
    await waitFor(() => expect(document.activeElement).toHaveAttribute('data-testid', 'first'));
    // With no F6 the viewport has no origin, so only the root stops the Escape.
    const { manager } = await mountToasts({ inPlace: true });
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    byId('toast-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('b'));
    await userEvent.keyboard('{Escape}');
    expect(manager.toasts.value.map((toast) => toast.id)).toEqual(['a']);
    expect(log).not.toContain('escape-key');
  });

  test('VUE-130: Escape in the viewport that no toast took returns the focus to the origin, and a popup under it gets no Escape', async () => {
    const log: string[] = [];
    mount(PopoverParts, {
      root: {
        open: true,
        onOpenChange: (_: boolean, details: { reason: string }) => log.push(details.reason),
      },
    });
    // The popup takes the focus after its first placement.
    await waitFor(() => expect(document.activeElement).toHaveAttribute('data-testid', 'first'));
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(byId('toast-before'));
    expect(manager.toasts.value).toHaveLength(1);
    expect(log).not.toContain('escape-key');
  });

  test('an Escape of a text composition closes nothing', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    toastRoot('a')!.focus();
    toastRoot('a')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }),
    );
    expect(manager.toasts.value).toHaveLength(1);
  });

  test('an Escape in content that a <Teleport> of the toast moves out of it closes nothing', async () => {
    const { manager } = await mountToasts({ list: { teleportedInput: true } });
    await added(manager, { id: 'a' });
    byId('moved').focus();
    await userEvent.keyboard('{Escape}');
    expect(manager.toasts.value).toHaveLength(1);
  });

  test('a close with a keyboard focus in the toast moves it to the next older toast that is not inert, else to the next newer one, else to the origin', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' });
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(toastRoot('b'));
    expect(toastRoot('b')!.matches(':focus-visible')).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(toastRoot('a'));
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('a close moves the focus to the next newer toast when no older toast can take it, and close() returns it to the origin', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}{Shift>}{Tab}{/Shift}');
    await pressF6();
    toastRoot('a')!.focus();
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(toastRoot('b'));
    manager.close();
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('with `limit` 1, Escape on the newest toast that Tab focused ends the focus state, and the time of the other toast runs', async () => {
    const { manager } = await mountToasts({ provider: { limit: 1 }, inPlace: true });
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    byId('toast-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('b'));
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    manager.update('a', { timeout: 100 });
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('a close ends the focus state when the origin cannot take the focus', async () => {
    const { manager } = await mountToasts({ provider: { limit: 1 } });
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    const origin = byId('toast-before') as HTMLInputElement;
    origin.focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('b'));
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    origin.disabled = true;
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    manager.update('a', { timeout: 100 });
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('a close with each other toast inert and no element to return to leaves the focus on no element, and Tab goes on to the next toast', async () => {
    const { manager } = await mountToasts({ provider: { limit: 1 }, inPlace: true });
    firstControl();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    byId('toast-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('b'));
    byId('toast-before').remove();
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(document.body);
    await waitFor(() => expect(toastRoot('b')).toBe(null));
    expect(toastRoot('a')).not.toHaveAttribute('inert');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('a'));
  });

  test('a close of the last toast whose action removes the origin of F6 leaves the focus on no element, and Tab goes on after the viewport', async () => {
    const { manager } = await mountToasts({ inPlace: true });
    const button = document.createElement('button');
    button.textContent = 'Button';
    byId('toast-before').after(button);
    onTestFinished(() => button.remove());
    await added(manager, {
      id: 'a',
      actionProps: {
        children: 'Undo',
        onClick: () => {
          button.remove();
          manager.close('a');
        },
      },
    });
    button.focus();
    await pressF6();
    await userEvent.keyboard('{Tab}{Tab}');
    expect(document.activeElement).toHaveTextContent('Undo');
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(document.body);
    await waitFor(() => expect(toastRoot('a')).toBe(null));
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(byId('toast-after'));
  });

  describe('a close with no F6', () => {
    test('gives the focus back to the element that had it, with no scroll, and Tab goes on from there', async () => {
      style(
        'body { height: 5000px } [data-testid="viewport"] { position: fixed; right: 0; bottom: 0 }',
      );
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' });
      const before = document.createElement('button');
      before.textContent = 'Button before';
      byId('toast-before').after(before);
      onTestFinished(() => before.remove());
      before.focus();
      await userEvent.keyboard('{Tab}{Tab}');
      expect(document.activeElement).toHaveTextContent('Undo');
      expect(document.activeElement!.matches(':focus-visible')).toBe(true);
      window.scrollTo(0, 3000);
      const scrolled = window.scrollY;
      expect(scrolled).toBeGreaterThan(0);
      await userEvent.keyboard('{Enter}');
      expect(manager.toasts.value).toEqual([]);
      expect(document.activeElement).toBe(before);
      await waitFor(() => expect(toastRoot('a')).toBe(null));
      // WebKit scrolls to a focus a few milliseconds after the call.
      await wait(100);
      expect(window.scrollY).toBe(scrolled);
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(byId('toast-after'));
    });

    test.each([
      { name: 'removed', change: (element: HTMLElement) => element.remove() },
      {
        name: 'disabled',
        change: (element: HTMLElement) => ((element as HTMLInputElement).disabled = true),
      },
    ])(
      'leaves the focus on no element when the element that had it before is $name, and Tab goes on after the viewport',
      async ({ change }) => {
        const { manager } = await mountToasts({ inPlace: true });
        firstControl();
        await addedWithAction(manager, { id: 'a' });
        byId('toast-before').focus();
        await userEvent.keyboard('{Tab}{Tab}');
        expect(document.activeElement).toHaveTextContent('Undo');
        change(byId('toast-before'));
        await userEvent.keyboard('{Enter}');
        expect(manager.toasts.value).toEqual([]);
        expect(document.activeElement).toBe(document.body);
        await waitFor(() => expect(toastRoot('a')).toBe(null));
        await userEvent.keyboard('{Tab}');
        expect(document.activeElement).toBe(byId('toast-after'));
      },
    );

    // Firefox can scroll to a focus from Tab later than the next key, so the case presses no key.
    test('leaves the focus on no element with no scroll', async () => {
      // With the toast out of the flow, its removal does not move the page.
      style('body { height: 5000px } [data-id] { position: absolute }');
      const { manager } = await mountToasts({ inPlace: true });
      await added(manager, { id: 'a', title: 'A' });
      byId('toast-before').focus({ preventScroll: true });
      toastRoot('a')!.focus({ preventScroll: true });
      byId('toast-before').remove();
      window.scrollTo(0, 3000);
      const scrolled = window.scrollY;
      expect(scrolled).toBeGreaterThan(0);
      manager.close();
      expect(document.activeElement).toBe(document.body);
      // WebKit scrolls to a focus a few milliseconds after the call.
      await wait(100);
      expect(window.scrollY).toBe(scrolled);
    });

    test('moves the focus to the other toast and then to the element that had it', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' }, { id: 'b' });
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}{Tab}');
      expect(toastRoot('b')!.contains(document.activeElement)).toBe(true);
      await userEvent.keyboard('{Enter}');
      expect(document.activeElement).toBe(toastRoot('a'));
      expect(toastRoot('a')!.matches(':focus-visible')).toBe(true);
      await userEvent.keyboard('{Tab}{Enter}');
      expect(manager.toasts.value).toEqual([]);
      expect(document.activeElement).toBe(byId('toast-before'));
    });

    test.each([
      { name: 'Shift+Tab', enter: () => userEvent.keyboard('{Shift>}{Tab}{/Shift}') },
      {
        name: 'a press on the root',
        enter: async () => {
          await userEvent.click(toastRoot('a')!, { position: { x: 5, y: 5 } });
          await userEvent.keyboard('{Tab}');
        },
      },
    ])('gives the focus back to the element that had it before $name', async ({ enter }) => {
      style('[data-id] { padding: 40px }');
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' });
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(toastRoot('a'));
      byId('toast-after').focus();
      await enter();
      expect(document.activeElement).toHaveTextContent('Undo');
      await userEvent.keyboard('{Enter}');
      expect(document.activeElement).toBe(byId('toast-after'));
    });

    test.each([
      {
        name: 'a call of `focus()`',
        enter: () => {
          toastRoot('a')!.focus();
          return Promise.resolve();
        },
      },
      {
        name: 'F6',
        enter: async () => {
          await pressF6();
          await userEvent.keyboard('{Tab}');
        },
      },
    ])(
      'leaves the focus on no element when $name moved it into the viewport from no element, and Tab goes on after the viewport',
      async ({ enter }) => {
        const { manager } = await mountToasts({ inPlace: true });
        firstControl();
        await addedWithAction(manager, { id: 'a' });
        byId('toast-before').focus();
        await userEvent.keyboard('{Tab}');
        (document.activeElement as HTMLElement).blur();
        await enter();
        await userEvent.keyboard('{Tab}');
        expect(document.activeElement).toHaveTextContent('Undo');
        await userEvent.keyboard('{Enter}');
        expect(manager.toasts.value).toEqual([]);
        expect(document.activeElement).toBe(document.body);
        await waitFor(() => expect(toastRoot('a')).toBe(null));
        await userEvent.keyboard('{Tab}');
        expect(document.activeElement).toBe(byId('toast-after'));
      },
    );

    test('after a close whose origin of F6 cannot take the focus, the next close gives the focus back to the element that had it before the next toast', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      const origin = byId('toast-before') as HTMLInputElement;
      await addedWithAction(manager, { id: 'a' });
      origin.focus();
      await pressF6();
      origin.disabled = true;
      manager.close();
      expect(document.activeElement).toBe(document.body);
      origin.disabled = false;
      await addedWithAction(manager, { id: 'b' });
      byId('toast-after').focus();
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(document.activeElement).toHaveTextContent('Undo');
      await userEvent.keyboard('{Enter}');
      expect(manager.toasts.value).toEqual([]);
      expect(document.activeElement).toBe(byId('toast-after'));
    });

    test('gives the focus back to the element that had it, also after the window lost the focus and got it back', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' });
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}{Tab}');
      const action = document.activeElement!;
      expect(action).toHaveTextContent('Undo');
      // Chromium and Firefox send these events, and the action stays the active element. WebKit
      // sends only the events of the window (test/measurements/tooltip.test.ts).
      action.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      window.dispatchEvent(new FocusEvent('blur'));
      window.dispatchEvent(new FocusEvent('focus'));
      action.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await userEvent.keyboard('{Enter}');
      expect(manager.toasts.value).toEqual([]);
      expect(document.activeElement).toBe(byId('toast-before'));
    });

    test('leaves the focus on no element when the focus left for another element since the window got it back, and came again from no element', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' });
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}');
      const root = toastRoot('a')!;
      expect(document.activeElement).toBe(root);
      root.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      window.dispatchEvent(new FocusEvent('blur'));
      window.dispatchEvent(new FocusEvent('focus'));
      root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      byId('toast-after').focus();
      byId('toast-after').blur();
      root.focus();
      manager.close();
      expect(document.activeElement).toBe(document.body);
    });

    test('an action that closes the last toast and adds one with the same id leaves the focus on no element when the element that had it before is gone', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await added(manager, {
        id: 'a',
        actionProps: {
          children: 'Undo',
          onClick: () => {
            manager.close('a');
            manager.add({ id: 'a', title: 'Undone', timeout: 0 });
          },
        },
      });
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}{Tab}');
      expect(document.activeElement).toHaveTextContent('Undo');
      byId('toast-before').remove();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(toastRoot('a')).toHaveTextContent('Undone'));
      await flushMicrotasks();
      expect(document.activeElement).toBe(document.body);
    });

    test.each([
      { name: 'that opens after the close of the last one', props: {}, opens: true },
      { name: 'that was inert at the close', props: { provider: { limit: 1 } }, opens: false },
    ])(
      'the timer of a toast $name runs when the close leaves the focus on no element',
      async ({ props, opens }) => {
        const { manager } = await mountToasts({ ...props, inPlace: true });
        if (!opens) await added(manager, { id: 'other', title: 'Other' });
        await addedWithAction(manager, { id: 'a' });
        byId('toast-before').focus();
        await userEvent.keyboard('{Tab}{Tab}');
        expect(document.activeElement).toHaveTextContent('Undo');
        byId('toast-before').remove();
        await userEvent.keyboard('{Enter}');
        expect(document.activeElement).toBe(document.body);
        if (opens) manager.add({ id: 'other', timeout: 100 });
        else manager.update('other', { timeout: 100 });
        await waitFor(() => expect(manager.toasts.value).toEqual([]));
      },
    );

    test('gives the focus back to the element that had it before Tab to a toast of high priority', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a', priority: 'high' });
      expect(viewport()).toHaveAttribute('tabindex', '0');
      byId('toast-before').focus();
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(toastRoot('a'));
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toHaveTextContent('Undo');
      await userEvent.keyboard('{Enter}');
      expect(manager.toasts.value).toEqual([]);
      expect(document.activeElement).toBe(byId('toast-before'));
    });

    test('returns the focus to the origin of F6, and not to the element that had it at the last focus into the viewport', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' });
      byId('toast-before').focus();
      await pressF6();
      expect(document.activeElement).toBe(viewport());
      byId('toast-after').focus();
      toastRoot('a')!.focus();
      await userEvent.keyboard('{Tab}{Enter}');
      expect(manager.toasts.value).toEqual([]);
      expect(document.activeElement).toBe(byId('toast-before'));
    });

    test.each([
      {
        name: 'a press on its action',
        close: () => userEvent.click(toastRoot('a')!.querySelector('button')!),
      },
      {
        name: '`close()`',
        close: async (manager: Manager) => {
          await userEvent.keyboard('{Tab}');
          expect(document.activeElement).toBe(toastRoot('a'));
          manager.close();
        },
      },
      {
        name: 'its timer, after a press',
        close: async (manager: Manager) => {
          await userEvent.click(toastRoot('a')!, { position: { x: 5, y: 5 } });
          expect(document.activeElement).toBe(toastRoot('a'));
          await userEvent.pointer({ coords: { x: 0, y: 0 } });
          manager.update('a', { timeout: 100 });
          await waitFor(() => expect(manager.toasts.value).toEqual([]));
        },
      },
    ])('gives the focus back when $name closes the last toast', async ({ close }) => {
      style('[data-id] { padding: 40px }');
      const { manager } = await mountToasts({ inPlace: true });
      await addedWithAction(manager, { id: 'a' });
      byId('toast-before').focus();
      await close(manager);
      expect(manager.toasts.value).toEqual([]);
      expect(document.activeElement).toBe(byId('toast-before'));
    });
  });
});

describe('two providers', () => {
  async function mountTwo() {
    const { exposed } = mount(ToastTwoProviders);
    await nextTick();
    const first = exposed.first as Manager;
    const second = exposed.second as Manager;
    const viewports = () =>
      ['first-viewport', 'second-viewport'].map((id) =>
        document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!,
      );
    return { first, second, viewports };
  }

  test('an update in one provider changes no toast of the other', async () => {
    const { first, second } = await mountTwo();
    const one = first.add({ title: 'First toast', timeout: 0 });
    second.add({ title: 'Second toast', timeout: 0 });
    await nextTick();
    first.update(one, { title: 'First toast updated' });
    await nextTick();
    expect(document.body).toHaveTextContent('First toast updated');
    expect(document.body).toHaveTextContent('Second toast');
    expect(document.body).not.toHaveTextContent('Second toast updated');
  });

  test.each(['F6', 'Shift+Tab'])(
    'F6 moves the focus to one viewport, and %s returns it to the page',
    async (exit) => {
      const { first, second, viewports } = await mountTwo();
      await added(first, { id: 'a', title: 'First' });
      await added(second, { id: 'b', title: 'Second' });
      byId('toast-before').focus();
      await pressF6();
      expect(viewports()).toContain(document.activeElement);
      if (exit === 'F6') await pressF6();
      else await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(document.activeElement).toBe(byId('toast-before'));
    },
  );

  test.each([
    { name: 'after F6, returns the focus to its origin', withF6: true },
    { name: 'with no F6, stays with the browser', withF6: false },
  ])('F6 in the focused first viewport $name, before the other provider', async ({ withF6 }) => {
    const { first, second, viewports } = await mountTwo();
    await added(first, { id: 'a', title: 'First' });
    await added(second, { id: 'b', title: 'Second' });
    byId('toast-before').focus();
    const [firstViewport] = viewports();
    if (withF6) await pressF6();
    else firstViewport!.focus();
    expect(document.activeElement).toBe(firstViewport);
    expect(firstViewport!.dispatchEvent(f6Event())).toBe(!withF6);
    expect(document.activeElement).toBe(withF6 ? byId('toast-before') : firstViewport);
  });

  test('a focus listener of the viewport that closes its last toast returns the focus to the origin, and the other provider leaves it there', async () => {
    const { exposed } = mount(ToastTwoProviders, {
      first: { viewport: { onFocus: () => (exposed.first as Manager).close() } },
    });
    await nextTick();
    await added(exposed.first as Manager, { id: 'a', title: 'First' });
    await added(exposed.second as Manager, { id: 'b', title: 'Second' });
    byId('toast-before').focus();
    await pressF6();
    expect(document.activeElement).toBe(byId('toast-before'));
  });
});

describe('the focus and the timers', () => {
  test('a focus listener of the viewport that moves the focus out keeps the stack collapsed, and the timers run', async () => {
    const { manager } = await mountToasts({
      list: { viewport: { onFocus: () => byId('toast-before').focus() } },
    });
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    expect(document.activeElement).toBe(byId('toast-before'));
    expect(viewport()).not.toHaveAttribute('data-expanded');
    manager.update('a', { timeout: 100 });
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('after a focus listener of the viewport closes the last toast, the stack is collapsed; a new toast waits only while the pointer is on the viewport', async () => {
    let closeAll = true;
    const { manager } = await mountToasts({
      list: {
        viewport: {
          onFocus: () => {
            if (closeAll) manager.close();
          },
        },
      },
    });
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    closeAll = false;
    expect(manager.toasts.value).toEqual([]);
    expect(document.activeElement).toBe(byId('toast-before'));
    await added(manager, { id: 'b', title: 'B' });
    expect(viewport()).not.toHaveAttribute('data-expanded');
    await userEvent.hover(toastRoot('b')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    manager.update('b', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
    await userEvent.pointer({ coords: { x: 0, y: 0 } });
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test.each(['the hover', 'the keyboard focus'])(
    'the timers stay stopped while %s stays after the other ends',
    async (stays) => {
      const { manager } = await mountToasts();
      await added(manager, { id: 'a', title: 'A', actionProps: { children: 'Undo' } });
      byId('toast-before').focus();
      await pressF6();
      await userEvent.keyboard('{Tab}{Tab}');
      expect(document.activeElement).toHaveTextContent('Undo');
      await userEvent.hover(toastRoot('a')!);
      if (stays === 'the hover') byId('toast-before').focus();
      else await userEvent.pointer({ coords: { x: 0, y: 0 } });
      manager.update('a', { timeout: 100 });
      await wait(300);
      expect(manager.toasts.value).toHaveLength(1);
      if (stays === 'the hover') await userEvent.pointer({ coords: { x: 0, y: 0 } });
      else byId('toast-before').focus();
      await waitFor(() => expect(manager.toasts.value).toEqual([]));
    },
  );

  test('Shift+Tab on the viewport after F6 returns the focus and starts the timers; Tab moves into the toasts and keeps them stopped', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    manager.update('a', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('a'));
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
    // The timers run while the focus is at the origin, between the two presses of F6.
    manager.update('a', { timeout: 0 });
    await pressF6();
    expect(document.activeElement).toBe(byId('toast-before'));
    await pressF6();
    expect(document.activeElement).toBe(viewport());
    manager.update('a', { timeout: 100 });
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(byId('toast-before'));
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('the stack stays expanded when the pointer leaves while a keyboard focus is in the viewport', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    await userEvent.hover(toastRoot('a')!);
    const content = toastRoot('a')!.querySelector('[data-testid="content"]')!;
    await waitFor(() => expect(content).toHaveAttribute('data-expanded'));
    await userEvent.pointer({ coords: { x: 0, y: 0 } });
    await wait(50);
    expect(viewport()).toHaveAttribute('data-expanded');
    expect(content).toHaveAttribute('data-expanded');
  });

  test('after a focus that left the viewport with no key, F6 again stops the timers', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    byId('toast-before').focus();
    await pressF6();
    expect(document.activeElement).toBe(viewport());
    expect(viewport()).toHaveAttribute('data-expanded');
    manager.update('a', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
  });

  test('a Tab past the last toast with an origin that cannot take the focus keeps the focus in the viewport; a focus outside it then starts the timers', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    const origin = byId('toast-before') as HTMLInputElement;
    origin.focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('a'));
    origin.disabled = true;
    // The root, its close button, and the sentinel after the toasts.
    await userEvent.keyboard('{Tab}{Tab}');
    expect(viewport().contains(document.activeElement)).toBe(true);
    byId('toast-after').focus();
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    manager.update('a', { timeout: 100 });
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('a touch in the viewport keeps the stack expanded; a press of the mouse outside it does not end the hover', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    await userEvent.hover(toastRoot('a')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    viewport().dispatchEvent(
      new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }),
    );
    document.body.dispatchEvent(
      new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }),
    );
    expect(viewport()).toHaveAttribute('data-expanded');
    manager.update('a', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
  });

  test('a mouse click on a toast with no keyboard focus before it keeps the timers stopped while the pointer stays', async () => {
    const { manager } = await mountToasts({ provider: { timeout: 300 } });
    await added(manager, { id: 'a', title: 'A' });
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.click(toastRoot('a')!.querySelector('h2')!);
    expect(document.activeElement).toBe(toastRoot('a'));
    manager.update('a', { timeout: 300 });
    await wait(600);
    expect(manager.toasts.value).toHaveLength(1);
  });
});

describe('the window', () => {
  const blur = () => window.dispatchEvent(new FocusEvent('blur'));
  const focus = () => window.dispatchEvent(new FocusEvent('focus'));

  test('a toast that comes while the window has no focus waits until the window has the focus', async () => {
    const { manager } = await mountToasts();
    blur();
    manager.add({ id: 'a', timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
    focus();
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('a blur of the window again before its focus settles keeps the timers stopped', async () => {
    const { manager } = await mountToasts();
    manager.add({ id: 'a', timeout: 100 });
    blur();
    focus();
    blur();
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
    focus();
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('a toast that comes after the window got the focus back while the list was empty runs its timer', async () => {
    const { manager } = await mountToasts();
    manager.add({ id: 'manual', timeout: 0 });
    blur();
    manager.close('manual');
    focus();
    manager.add({ id: 'a', timeout: 100 });
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('a toast that a focus listener of the window adds, after a blur with an empty list, runs its timer', async () => {
    const { manager } = await mountToasts();
    blur();
    const add = () => manager.add({ id: 'a', timeout: 100 });
    window.addEventListener('focus', add);
    onTestFinished(() => window.removeEventListener('focus', add));
    focus();
    expect(manager.toasts.value).toHaveLength(1);
    await waitFor(() => expect(manager.toasts.value).toEqual([]));
  });

  test('the timers stay stopped when the window gets the focus back while the pointer is on a toast', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    await userEvent.hover(toastRoot('a')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    blur();
    focus();
    manager.update('a', { timeout: 100 });
    await wait(300);
    expect(manager.toasts.value).toHaveLength(1);
  });

  test('a viewport in a frame takes F6 of the frame, also after its list was empty', async () => {
    const frame = document.body.appendChild(document.createElement('iframe'));
    frame.title = 'Frame';
    onTestFinished(() => frame.remove());
    const target = frame.contentDocument!.body;
    const { manager } = await mountToasts({ portal: { to: target } });
    const frameF6 = () =>
      frame.contentWindow!.dispatchEvent(
        new (frame.contentWindow as unknown as typeof window).KeyboardEvent('keydown', {
          key: 'F6',
          cancelable: true,
        }),
      );
    const frameViewport = () => target.querySelector('[data-testid="viewport"]');
    for (const id of ['a', 'b']) {
      manager.add({ id, title: id, timeout: 0 });
      await waitFor(() => expect(target.querySelector(`[data-id="${id}"]`)).not.toBe(null));
      frameF6();
      expect(frame.contentDocument!.activeElement).toBe(frameViewport());
      manager.close();
      await waitFor(() => expect(target.querySelector('[data-id]')).toBe(null));
    }
  });
});

describe('the focus at a close', () => {
  test('Tab from the viewport skips a toast in its leave', async () => {
    style('.toast-leave-active { transition: opacity 2s } .toast-leave-to { opacity: 0 }');
    const { manager } = await mountToasts();
    await added(manager, { id: 'old', title: 'Old' }, { id: 'new', title: 'New' });
    const leaving = toastRoot('new')!;
    manager.close('new');
    await nextTick();
    expect(leaving.isConnected).toBe(true);
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('old'));
  });

  test('Tab from the viewport with no toast that can take the focus returns the focus to the origin', async () => {
    const { manager } = await mountToasts({ provider: { limit: 0 } });
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test('a close of the focused toast and of a toast in its leave moves the focus past the toast in its leave', async () => {
    style('.toast-leave-active { transition: opacity 2s } .toast-leave-to { opacity: 0 }');
    const { manager } = await mountToasts();
    await added(
      manager,
      { id: 'oldest', title: 'Oldest' },
      { id: 'middle', title: 'Middle' },
      { id: 'newest', title: 'Newest' },
    );
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('newest'));
    manager.close('middle');
    manager.close('newest');
    expect(document.activeElement).toBe(toastRoot('oldest'));
  });

  test('a close with the focus outside the viewport leaves the focus', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' }, { id: 'b', title: 'B' });
    byId('toast-before').focus();
    manager.close();
    expect(document.activeElement).toBe(byId('toast-before'));
  });

  test.each([
    {
      name: 'adds a toast that has no root yet',
      setup: (manager: Manager) => [
        { id: 'only', title: 'Only', onClose: () => manager.add({ id: 'later', title: 'Later' }) },
      ],
      focused: 'only',
      next: () => byId('toast-before'),
    },
    {
      name: 'closes another toast',
      setup: (manager: Manager) => [
        { id: 'oldest', title: 'Oldest' },
        { id: 'middle', title: 'Middle', onClose: () => manager.close('oldest') },
        { id: 'newest', title: 'Newest' },
      ],
      focused: 'middle',
      next: () => toastRoot('newest'),
    },
    {
      name: 'adds another toast',
      setup: (manager: Manager) => [
        { id: 'oldest', title: 'Oldest' },
        {
          id: 'middle',
          title: 'Middle',
          onClose: () => manager.add({ id: 'added', title: 'Added' }),
        },
        { id: 'newest', title: 'Newest' },
      ],
      focused: 'middle',
      next: () => toastRoot('oldest'),
    },
  ])(
    'a close of the focused toast whose `onClose` $name moves the focus to a toast that stays, else to the origin',
    async ({ setup, focused, next }) => {
      const { manager } = await mountToasts();
      await added(manager, ...setup(manager));
      byId('toast-before').focus();
      await pressF6();
      toastRoot(focused)!.focus();
      await userEvent.keyboard('{Shift}');
      expect(toastRoot(focused)!.matches(':focus-visible')).toBe(true);
      await userEvent.keyboard('{Escape}');
      expect(document.activeElement).toBe(next());
    },
  );

  test('a close of the focused toast moves the focus to a newer toast when the next older one was over the limit', async () => {
    const { manager } = await mountToasts({ provider: { limit: 2 } });
    await added(
      manager,
      { id: 'oldest', title: 'Oldest' },
      { id: 'middle', title: 'Middle' },
      { id: 'newest', title: 'Newest' },
    );
    expect(toastRoot('oldest')).toHaveAttribute('inert');
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}{Tab}{Tab}');
    expect(document.activeElement).toBe(toastRoot('middle'));
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(toastRoot('newest'));
  });
});

describe('the names and the announcements', () => {
  test('VUE-56: the root names its last title; when that title goes, the one that stays; a default slot is content', async () => {
    const list = reactive<Props>({ titleText: 'Slot title', secondTitle: true });
    const { manager } = await mountToasts({ list });
    await added(manager, { id: 'a', description: 'Description' });
    const root = toastRoot('a')!;
    const [first, second] = root.querySelectorAll('h2');
    expect(first).toHaveTextContent('Slot title');
    expect(second).toHaveTextContent('Second');
    expect(root).toHaveAttribute('aria-labelledby', second!.id);
    list.secondTitle = false;
    await nextTick();
    expect(root).toHaveAttribute('aria-labelledby', first!.id);
  });

  test('the root loses its name and its description when the title and the description unmount, and gets them again when they mount', async () => {
    const list = reactive<Props>({ withoutLabels: false });
    const { manager } = await mountToasts({ list });
    await added(manager, { id: 'a', title: 'Title', description: 'Description' });
    const root = toastRoot('a')!;
    expect(root).toHaveAttribute('aria-labelledby', root.querySelector('h2')!.id);
    expect(root).toHaveAttribute('aria-describedby', root.querySelector('p')!.id);
    list.withoutLabels = true;
    await nextTick();
    expect(root).not.toHaveAttribute('aria-labelledby');
    expect(root).not.toHaveAttribute('aria-describedby');
    list.withoutLabels = false;
    await nextTick();
    expect(root.querySelector('h2')).toHaveTextContent('Title');
    expect(root.querySelector('p')).toHaveTextContent('Description');
    expect(root).toHaveAttribute('aria-labelledby', root.querySelector('h2')!.id);
    expect(root).toHaveAttribute('aria-describedby', root.querySelector('p')!.id);
  });

  describe('VUE-205: a label in the `element` slot', () => {
    type Slots = { title: LabelSlot; description: LabelSlot };

    async function mountLabels(shown: Slots, toast: Props, heading = { text: '' }) {
      const slots = reactive({ ...shown });
      const { exposed } = mount(ToastLabelSlots, { slots, heading });
      await nextTick();
      const manager = exposed.manager as Manager;
      await added(manager, { id: 'a', ...toast });
      await nextTick();
      const root = toastRoot('a')!;
      return {
        root,
        manager,
        slots,
        title: root.querySelector('h3'),
        description: root.querySelector('p'),
      };
    }

    test.each([
      {
        name: 'an empty title element names nothing, and the description names the toast',
        slots: { title: 'label', description: 'label' },
        toast: { description: 'Saved' },
        labelledby: 'description',
        describedby: undefined,
      },
      {
        name: 'a title element with a text of the developer names a toast with no title',
        slots: { title: 'text', description: 'label' },
        toast: { description: 'Saved' },
        labelledby: 'title',
        describedby: 'description',
      },
      {
        name: 'a title slot with no element names no id, and the description names the toast',
        slots: { title: 'none', description: 'label' },
        toast: { title: 'Title', description: 'Saved' },
        labelledby: 'description',
        describedby: undefined,
      },
      {
        name: 'an empty description element describes nothing',
        slots: { title: 'label', description: 'label' },
        toast: { title: 'Title' },
        labelledby: 'title',
        describedby: undefined,
      },
      {
        name: 'a description element with a text of the developer describes a toast with no description',
        slots: { title: 'label', description: 'text' },
        toast: { title: 'Title' },
        labelledby: 'title',
        describedby: 'description',
      },
      {
        name: 'a description slot with no element describes nothing',
        slots: { title: 'label', description: 'none' },
        toast: { title: 'Title', description: 'Saved' },
        labelledby: 'title',
        describedby: undefined,
      },
    ] as const)('$name', async ({ slots, toast, labelledby, describedby }) => {
      const labels = await mountLabels(slots, toast);
      const id = (label: 'title' | 'description' | undefined) => label && labels[label]!.id;
      expect(labels.root.getAttribute('aria-labelledby') ?? undefined).toBe(id(labelledby));
      expect(labels.root.getAttribute('aria-describedby') ?? undefined).toBe(id(describedby));
      // The slots render also when the toast has no such label.
      if (slots.title !== 'none') expect(labels.title).not.toBe(null);
      if (slots.description !== 'none') expect(labels.description).not.toBe(null);
      expect(labels.root.querySelector('button')).toHaveTextContent('Undo');
    });

    test('the root follows a change of the content of the element', async () => {
      const { root, manager, title, description } = await mountLabels(
        { title: 'label', description: 'label' },
        { description: 'Saved' },
      );
      expect(root).toHaveAttribute('aria-labelledby', description!.id);
      manager.update('a', { title: 'Done' });
      await waitFor(() => expect(root).toHaveAttribute('aria-labelledby', title!.id));
      expect(root).toHaveAttribute('aria-describedby', description!.id);
      manager.update('a', { title: '' });
      await waitFor(() => expect(root).toHaveAttribute('aria-labelledby', description!.id));
      expect(root).not.toHaveAttribute('aria-describedby');
    });

    test('the root follows a component in the slot that changes its own content', async () => {
      const heading = reactive({ text: '' });
      const { root, title, description } = await mountLabels(
        { title: 'component', description: 'label' },
        { description: 'Saved' },
        heading,
      );
      expect(root).toHaveAttribute('aria-labelledby', description!.id);
      heading.text = 'Done';
      await waitFor(() => expect(root).toHaveAttribute('aria-labelledby', title!.id));
      heading.text = '';
      await waitFor(() => expect(root).toHaveAttribute('aria-labelledby', description!.id));
    });

    test('the root follows an element that the slot renders after the mount, and that goes', async () => {
      const { root, slots, description } = await mountLabels(
        { title: 'none', description: 'label' },
        { title: 'Title', description: 'Saved' },
      );
      expect(root).toHaveAttribute('aria-labelledby', description!.id);
      slots.title = 'label';
      const title = await waitFor(() => {
        const element = root.querySelector('h3')!;
        expect(root).toHaveAttribute('aria-labelledby', element.id);
        return element;
      });
      expect(title).toHaveTextContent('Title');
      expect(root).toHaveAttribute('aria-describedby', description!.id);
      slots.title = 'none';
      await waitFor(() => expect(root).toHaveAttribute('aria-labelledby', description!.id));
      expect(root).not.toHaveAttribute('aria-describedby');
    });
  });

  test('VUE-99: a toast with no title takes the name of its description; a name of the developer wins', async () => {
    const root = reactive<Props>({});
    const { manager } = await mountToasts({ list: { root } });
    await added(manager, { id: 'a', description: 'Saved' });
    const element = toastRoot('a')!;
    const description = element.querySelector('p')!;
    expect(element).toHaveAttribute('aria-labelledby', description.id);
    expect(element).not.toHaveAttribute('aria-describedby');
    root['aria-label'] = 'File';
    await nextTick();
    expect(element).toHaveAttribute('aria-label', 'File');
    expect(element).not.toHaveAttribute('aria-labelledby');
    expect(element).toHaveAttribute('aria-describedby', description.id);
    manager.update('a', { title: 'Title' });
    await nextTick();
    expect(element).toHaveAttribute('aria-labelledby', element.querySelector('h2')!.id);
  });

  test.each([
    { name: 'a text', label: 'Text', shown: true },
    { name: '0', label: 0, shown: true },
    { name: 'an empty text', label: '', shown: false },
    { name: 'null', label: null, shown: false },
    { name: 'a Boolean', label: true, shown: false },
    { name: '`false`', label: false, shown: false },
    { name: '`undefined`', label: undefined, shown: false },
    { name: 'NaN', label: Number.NaN, shown: true },
  ])(
    'a title, a description and an action with $name as the label render: $shown',
    async ({ label, shown }) => {
      const { manager } = await mountToasts();
      await added(manager, {
        id: 'a',
        title: label,
        description: label,
        actionProps: { children: label },
      });
      const root = toastRoot('a')!;
      expect(!!root.querySelector('h2')).toBe(shown);
      expect(!!root.querySelector('p')).toBe(shown);
      expect(root.querySelectorAll('button')).toHaveLength(shown ? 2 : 1);
      if (shown) expect(root.querySelector('h2')).toHaveTextContent(String(label));
      else {
        expect(root).not.toHaveAttribute('aria-labelledby');
        expect(root).not.toHaveAttribute('aria-describedby');
      }
    },
  );

  test.each([
    { name: 'components', list: {}, title: BoldTitle },
    {
      name: 'components with `as`',
      title: BoldTitle,
      list: { title: { as: 'h2' }, description: { as: 'p' }, action: { as: 'button' } },
    },
    ...vnodeLabelCases({ name: 'a title function', list: {}, title: () => h('strong', 'Bold') }),
  ])('renders the title, description and action with $name', async ({ list, title }) => {
    const { manager } = await mountToasts({ list });
    await added(
      manager,
      reactive({
        id: 'a',
        priority: 'high',
        title,
        description: SavedDescription,
        actionProps: { children: SaveFailed },
      }),
    );
    const root = toastRoot('a')!;
    expect(root.querySelector('h2 > strong')).toHaveTextContent('Bold');
    expect(root.querySelector('p > em')).toHaveTextContent('Saved');
    expect(root.querySelector('button > span')).toHaveTextContent('Save failed');
    await waitFor(() =>
      expect(document.querySelector('[role="alert"]')).toHaveTextContent('Bold Saved'),
    );
  });

  test('`actionProps` gives the attributes and the listeners of the action', async () => {
    const onClick = vi.fn();
    const { manager } = await mountToasts();
    await added(manager, {
      id: 'a',
      actionProps: { children: 'Undo', onClick, 'aria-label': 'Undo the change' },
    });
    const action = toastRoot('a')!.querySelector('button')!;
    expect(action).toHaveAttribute('aria-label', 'Undo the change');
    await userEvent.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('the action shows the content of `actionProps.children` over its slot, and its slot with no `actionProps`', async () => {
    const { manager } = await mountToasts({ list: { actionText: 'From the slot' } });
    await added(manager, { id: 'a', actionProps: { children: 'Undo' } }, { id: 'b' });
    expect(toastRoot('a')!.querySelector('button')).toHaveTextContent('Undo');
    expect(toastRoot('b')!.querySelector('button')).toHaveTextContent('From the slot');
  });

  test('a slot that comes after the mount is content', async () => {
    const list = reactive<Props>({ titleText: '' });
    const { manager } = await mountToasts({ list });
    await added(manager, { id: 'a', description: 'Description' });
    const root = toastRoot('a')!;
    expect(root.querySelector('h2')).toBe(null);
    list.titleText = 'Later';
    await nextTick();
    expect(root.querySelector('h2')).toHaveTextContent('Later');
    expect(root).toHaveAttribute('aria-labelledby', root.querySelector('h2')!.id);
    list.titleText = '';
    await nextTick();
    expect(root.querySelector('h2')).toBe(null);
    // VUE-99: the description names a toast with no title.
    expect(root).toHaveAttribute('aria-labelledby', root.querySelector('p')!.id);
  });

  test('the description enters at once when it shows again during its leave, and the root names it', async () => {
    const { exposed } = mount(ToastLabelInTransition);
    await nextTick();
    const manager = exposed.manager as Manager;
    await added(manager, { id: 'a', description: 'Old' });
    const root = toastRoot('a')!;
    const descriptions = () => [...root.querySelectorAll('p')];
    const [old] = descriptions();
    manager.update('a', { description: '' });
    await nextTick();
    manager.update('a', { description: 'New' });
    await nextTick();
    expect(descriptions().find((element) => element !== old)).toHaveClass(
      'description-enter-active',
    );
    await waitFor(() => {
      expect(descriptions()).toHaveLength(1);
      expect(descriptions()[0]).not.toBe(old);
      expect(descriptions()[0]!.className).toBe('');
    });
    expect(descriptions()[0]).toHaveTextContent('New');
    expect(root).toHaveAttribute('aria-labelledby', descriptions()[0]!.id);
  });

  test('VUE-93: an empty `id` counts as none', async () => {
    const { manager } = await mountToasts({ list: { title: { id: '' } } });
    await added(manager, { id: 'a', title: 'Title' });
    const title = toastRoot('a')!.querySelector('h2')!;
    expect(title.id).not.toBe('');
    expect(toastRoot('a')).toHaveAttribute('aria-labelledby', title.id);
  });

  test('a child can add a toast at mount before its root registers', async () => {
    mount(ToastElementSlots);
    await flushMicrotasks();
    expect(toastRoot('a')).toHaveTextContent('Title');
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(1);
    expect(document.querySelector('[role="status"]')).toHaveTextContent('Title');
  });

  test('a client portal announces both adds from setup once the viewport registers', async () => {
    mount(ToastServer, { portal: true });
    await flushMicrotasks();
    expect(document.querySelectorAll('[role="group"]')).toHaveLength(2);
    expect(document.querySelectorAll('[aria-atomic="true"]')).toHaveLength(2);
    expect(document.querySelector('[role="alert"]')).toHaveTextContent('Bold Saved');
    expect(document.querySelector('[role="status"]')).toHaveTextContent('Plain');
  });

  test('an empty viewport with keyboard focus pauses a new toast and admits Tab', async () => {
    const { manager } = await mountToasts({ inPlace: true });
    await added(manager, { id: 'first', title: 'First', priority: 'high' });
    byId('toast-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('first'));
    manager.close();
    await nextTick();
    viewport().focus();
    expect(viewport().matches(':focus-visible')).toBe(true);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    manager.add({ id: 'next', title: 'Next', priority: 'high', timeout: 150 });
    await nextTick();
    expect(document.querySelector('[role="alert"]')).toHaveTextContent('Next');
    vi.advanceTimersByTime(200);
    await nextTick();
    expect(toastRoot('next')).toHaveAttribute('tabindex', '0');
    vi.useRealTimers();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(toastRoot('next'));
  });

  function portalHost() {
    const host = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => host.remove());
    return host;
  }

  test.each([false, true])('a shadow portal restores the F6 origin after Tab=%s', async (tab) => {
    const shadow = portalHost().attachShadow({ mode: 'open' });
    const { manager } = await mountToasts({ portal: { to: shadow } });
    const origin = portalHost()
      .attachShadow({ mode: 'open' })
      .appendChild(document.createElement('input'));
    manager.add({ id: 'file', title: 'Ready', timeout: 0 });
    await nextTick();
    origin.focus();
    await pressF6();
    expect(shadow.activeElement).toBe(shadow.querySelector('[role="region"]'));
    if (tab) {
      await userEvent.keyboard('{Tab}');
      expect(shadow.activeElement).toBe(shadow.querySelector('[role="group"]'));
    }
    manager.close(tab ? 'file' : undefined);
    await nextTick();
    expect(origin.matches(':focus')).toBe(true);
  });

  test('a leave in a shadow portal releases the hover pause when the transition ends', async () => {
    const shadow = portalHost().attachShadow({ mode: 'open' });
    let finish!: () => void;
    const { manager } = await mountToasts({
      portal: { to: shadow },
      list: { group: { css: false, onLeave: (_: Element, done: () => void) => (finish = done) } },
    });
    const region = shadow.querySelector('[role="region"]')!;
    const onRemove = vi.fn();
    region.dispatchEvent(new MouseEvent('mouseenter'));
    manager.add({ id: 'next', timeout: 150 });
    manager.add({ id: 'leaving', timeout: 0, onRemove });
    await nextTick();
    manager.close('leaving');
    await nextTick();
    region.dispatchEvent(new MouseEvent('mouseleave'));
    expect(onRemove).not.toHaveBeenCalled();
    expect(region).toHaveAttribute('data-expanded');
    finish();
    await flushMicrotasks();
    expect(onRemove).toHaveBeenCalledOnce();
    expect(region).not.toHaveAttribute('data-expanded');
    await waitFor(() => expect(manager.toasts.value).toHaveLength(0));
    finish();
  });

  test('Tab and Shift+Tab enter the opposite ends of a shadow portal', async () => {
    const host = portalHost();
    const shadow = host.attachShadow({ mode: 'open' });
    const { manager } = await mountToasts({ portal: { to: shadow } });
    // The order of two disconnected nodes can depend on their identities.
    const origin = byId('toast-before');
    origin.after(host);
    for (const id of ['last', 'first'])
      manager.add({ id, title: id, priority: 'high', timeout: 0 });
    await nextTick();
    origin.focus();
    await userEvent.keyboard('{Tab}');
    expect(shadow.activeElement).toBe(shadow.querySelector('[data-id="first"]'));
    host.after(origin);
    origin.focus();
    await nextTick();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(shadow.activeElement).toBe(shadow.querySelector('[data-id="last"]'));
  });

  test.each(['another host', 'an ancestor', 'the same host by element'])(
    'a move to %s preserves F6 focus, the timer pause and the return target',
    async (move) => {
      const host: HTMLElement = portalHost();
      host.id = 'notifications';
      const same = move === 'the same host by element';
      const portal = reactive({
        to: same ? '#notifications' : host,
        defer: move !== 'another host',
      });
      const { manager } = await mountToasts({ portal });
      await added(manager, { id: 'file', title: 'Ready' });
      await focusViewport();
      const region = viewport();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      manager.update('file', { timeout: 150 });
      portal.to = same ? host : move === 'another host' ? portalHost() : document.body;
      await flushMicrotasks();
      expect(region.parentElement).toBe(portal.to);
      expect(document.activeElement).toBe(region);
      vi.advanceTimersByTime(300);
      expect(manager.toasts.value).toHaveLength(1);
      region.dispatchEvent(f6Event());
      expect(document.activeElement).toBe(byId('toast-before'));
      vi.advanceTimersByTime(150);
      expect(manager.toasts.value).toHaveLength(0);
    },
  );

  test('a portal move just after the focus of the window keeps the focus on the viewport', async () => {
    const from = portalHost();
    // The hosts come before the inputs, so the viewport is the first tab stop after the move too.
    const to = portalHost();
    const portal = reactive({ to: from });
    const { manager } = await mountToasts({ portal });
    await added(manager, { id: 'file', title: 'Ready', priority: 'high' });
    byId('toast-before').focus();
    window.dispatchEvent(new FocusEvent('focus'));
    window.dispatchEvent(f6Event());
    expect(document.activeElement).toBe(viewport());
    portal.to = to;
    await flushMicrotasks();
    expect(viewport().parentElement).toBe(to);
    expect(document.activeElement).toBe(viewport());
  });

  test('a portal move waits for the destination to connect before it restores focus and announces', async () => {
    const host = portalHost();
    const portal = reactive({ to: host, defer: true });
    const { manager } = await mountToasts({ portal });
    await added(manager, { id: 'file', title: 'Ready', priority: 'high' });
    await focusViewport();
    const destination = document.createElement('div');
    const heard = listenForAnnouncements(destination);
    portal.to = destination;
    manager.update('file', { title: 'Saved' });
    await flushMicrotasks();
    expect(destination.querySelector('[role=alert]')).toBe(null);
    host.appendChild(destination);
    await flushMicrotasks();
    expect(document.activeElement).toBe(viewport());
    expect(heard()).toEqual(['Saved']);
  });

  test('a change of root tag keeps the slot edit in the same flush', async () => {
    const list = reactive({ root: { as: 'div' }, titleText: 'One' });
    const { manager } = await mountToasts({ list });
    await added(manager, { id: 'file' });
    const heard = listenForAnnouncements();
    list.root.as = 'section';
    list.titleText = 'Two';
    await flushMicrotasks();
    expect(toastRoot('file')!.localName).toBe('section');
    expect(heard()).toEqual(['Two']);
  });

  test('a teleported description announces a slot edit before a timeout update', async () => {
    const list = reactive({ descriptionText: 'One' });
    const { manager } = await mountToasts({ wrapped: true, list });
    await added(manager, { id: 'file', title: 'Steps' });
    const heard = listenForAnnouncements();
    list.descriptionText = 'Two';
    await flushMicrotasks();
    expect(toastRoot('file')).toHaveAccessibleDescription('Two');
    expect(heard()).toEqual(['Steps Two']);
    const extra = listenForAnnouncements();
    manager.update('file', { timeout: 0 });
    await flushMicrotasks();
    expect(extra()).toEqual([]);
  });

  test.each([
    {
      name: 'content visibility',
      html: 'Public<div style="content-visibility:hidden">Private<i aria-hidden="true">icon</i></div>',
      change: (title: HTMLElement) => title.querySelector('div')!.removeAttribute('style'),
      before: 'Public',
      after: 'Public Private',
    },
    {
      name: 'content visibility on an inline span',
      html: 'Total <span style="content-visibility:hidden">42 USD</span>',
      change: (title: HTMLElement) => (title.querySelector('span')!.textContent = '52 USD'),
      before: 'Total 42 USD',
      after: 'Total 52 USD',
    },
    {
      name: 'capitalization across an underscore',
      html: '<span style="text-transform:capitalize">file_name saved</span>',
      change: (title: HTMLElement) =>
        (title.querySelector('span')!.textContent = 'file_Name saved'),
      before: 'File_name Saved',
      after: 'File_Name Saved',
    },
    {
      name: 'an image title and presentational roles',
      html: 'Order<span role="img" title="paid"></span><img role="NONE" alt="icon"><img role="Presentation" alt="dot">',
      change: (title: HTMLElement) => title.querySelector('span')!.setAttribute('title', 'failed'),
      before: 'Order paid',
      after: 'Order failed',
    },
    {
      name: 'SVG text beside an icon',
      html: 'Balance<svg><text>42</text></svg><i aria-hidden="true">icon</i>',
      change: (title: HTMLElement) => (title.querySelector('text')!.textContent = '52'),
      before: 'Balance 42',
      after: 'Balance 52',
    },
    {
      name: 'inline grid and image alternatives',
      html: 'Pay<span style="display:inline-grid">by</span><img alt="card"><img alt=""><b hidden>secret</b>',
      change: (title: HTMLElement) =>
        title.querySelector('img')!.setAttribute('aria-label', 'phone'),
      before: 'Pay by card',
      after: 'Pay by phone',
    },
  ])(
    'the announcement matches the group name for $name',
    async ({ html, change, before, after }) => {
      const { manager } = await mountToasts();
      await added(manager, { id: 'file', title: 'File' });
      const title = toastRoot('file')!.querySelector('h2')!;
      const heard = listenForAnnouncements();
      const check = async (name: string) => {
        await flushMicrotasks();
        if (server.browser === 'chromium') {
          const group = (await chromiumNodes()).find((node) => node.role?.value === 'group');
          expect(group?.name?.value.trim()).toBe(name);
        }
      };
      title.innerHTML = html;
      await check(before);
      change(title);
      await check(after);
      expect(heard()).toEqual(before === after ? [before] : [before, after]);
    },
  );

  test.each([
    {
      name: 'an empty image alternative with a tooltip',
      html: 'Photo<img alt="" title="Star" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E">',
      change: (title: HTMLElement) => (title.querySelector('img')!.title = 'Moon'),
      messages: ['Photo'],
    },
    {
      name: 'a visible sibling that names an image',
      html: 'Order <span role="img" aria-labelledby="state"></span><span id="state">Paid</span>',
      change: (title: HTMLElement) => (title.querySelector('#state')!.textContent = 'Refunded'),
      messages: ['Order Paid', 'Order Refunded'],
    },
    {
      name: 'an image named by a preceding sibling',
      html: 'Order <span id="state">Paid</span><img aria-labelledby="state" alt="Icon">',
      change: (title: HTMLElement) => (title.querySelector('#state')!.textContent = 'Refunded'),
      messages: ['Order Paid', 'Order Refunded'],
    },
    {
      name: 'a referenced image name',
      html: 'Order<span role="img" aria-labelledby="state" aria-label="label" title="title"></span><span hidden id="state">paid</span>',
      change: (title: HTMLElement) => (title.querySelector('#state')!.textContent = 'failed'),
      messages: ['Order paid', 'Order failed'],
    },
    {
      name: 'hidden descendants of a referenced image name',
      html: 'Order<span role="img" aria-labelledby="state"></span><span hidden id="state">Paid<span hidden>private</span><i aria-hidden="true">icon</i><svg><metadata>data</metadata></svg></span>',
      change: (title: HTMLElement) =>
        (title.querySelector('#state span')!.textContent = 'internal'),
      messages: ['Order Paid'],
    },
    {
      name: 'hidden SVG titles',
      html: 'Total<svg><title aria-hidden="true">Star</title><text>42</text></svg><svg><title hidden>Moon</title><text>USD</text></svg>',
      change: (title: HTMLElement) => {
        title.querySelector('text')!.textContent = '52';
        title.querySelector('title[hidden]')!.removeAttribute('hidden');
      },
      messages: ['Total 42 USD', 'Total 52 Moon'],
    },
    {
      name: 'SVG metadata and descriptions',
      html: 'Total<svg><metadata>Private</metadata><desc>Info</desc><text>42</text></svg>',
      change: (title: HTMLElement) => (title.querySelector('metadata')!.textContent = 'Internal'),
      messages: ['Total 42'],
    },
    {
      name: 'control fallbacks and select options',
      html: 'Upload <progress value="0.8">0%</progress><meter>Empty</meter><canvas>Chart</canvas><object>File</object><video>Clip</video><audio>Sound</audio><select><option>One</option><option>Two</option></select>',
      change: (title: HTMLElement) => (title.querySelector('progress')!.textContent = '10%'),
      messages: ['Upload'],
    },
    {
      name: 'a line break in a transformed run',
      html: '<span style="text-transform:uppercase">saved<br>report</span>',
      change: (title: HTMLElement) => title.querySelector('span')!.removeAttribute('style'),
      messages: ['SAVED REPORT', 'saved report'],
    },
    {
      name: 'a box in a transformed run',
      html: '<span style="text-transform:uppercase">invoice<span style="display:inline-block">in</span>progress</span>',
      change: (title: HTMLElement) => title.querySelector('span')!.removeAttribute('style'),
      messages: ['INVOICE IN PROGRESS', 'invoice in progress'],
    },
    {
      name: 'an exclusion in a transformed run',
      html: '<span style="text-transform:uppercase">us<i aria-hidden="TRUE">icon</i><b>d</b></span>',
      change: (title: HTMLElement) => title.querySelector('i')!.remove(),
      messages: ['usd', 'USD'],
    },
  ])('the message text for $name', async ({ html, change, messages }) => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'file', title: 'File' });
    const title = toastRoot('file')!.querySelector('h2')!;
    const heard = listenForAnnouncements();
    title.innerHTML = html;
    await flushMicrotasks();
    change(title);
    await flushMicrotasks();
    expect(heard()).toEqual(messages);
  });

  test('a wrapper style or class change announces only the text it reveals', async () => {
    style(`
      [data-id="file"] { min-height: 200px }
      [data-id="file"] p { display: contents }
      [data-id="file"] .summary-only p { display: none }
    `);
    const { manager } = await mountToasts();
    await added(manager, { id: 'file', title: 'Visible', description: 'Details' });
    const content = toastRoot('file')!.querySelector<HTMLElement>('[data-testid="content"]')!;
    const heard = listenForAnnouncements();
    content.className = 'summary-only';
    await flushMicrotasks();
    content.hidden = true;
    await flushMicrotasks();
    expect(document.querySelector('[role="status"]')).toBe(null);
    content.hidden = false;
    content.style.display = 'none';
    content.className = '';
    await flushMicrotasks();
    content.style.display = '';
    await flushMicrotasks();
    expect(heard()).toEqual(['Visible', 'Visible Details']);
    const extra = listenForAnnouncements();
    manager.update('file', { timeout: 0 });
    await flushMicrotasks();
    expect(extra()).toEqual([]);
  });

  test('a data attribute in a label changes the announcement only when the text changes', async () => {
    style('[data-state="closed"] strong { display: none }');
    const { manager } = await mountToasts({ list: { title: { 'data-state': 'closed' } } });
    await added(manager, { id: 'file', title: BoldTitle, description: 'File' });
    const title = toastRoot('file')!.querySelector('h2')!;
    const heard = listenForAnnouncements();
    title.dataset.state = 'open';
    await flushMicrotasks();
    title.dataset.state = 'other';
    await flushMicrotasks();
    expect(heard()).toEqual(['Bold File']);
  });

  test('a visible child of a hidden title supplies the add and edit', async () => {
    style(
      '[data-id="file"] h2 { visibility: hidden } [data-id="file"] strong { visibility: visible; text-transform: uppercase }',
    );
    const { manager } = await mountToasts();
    const heard = listenForAnnouncements();
    await added(manager, { id: 'file', title: BoldTitle });
    const title = toastRoot('file')!.querySelector('h2')!;
    title.prepend('Hidden');
    title.querySelector('strong')!.textContent = 'Saved';
    await flushMicrotasks();
    expect(heard()).toEqual(['BOLD', 'SAVED']);
  });

  test.each(['inline-block', 'inline-flex'])(
    'adjacent inline boxes (%s) keep word boundaries and ordinary inline runs stay together',
    async (box) => {
      const { manager } = await mountToasts();
      await added(manager, { id: 'file', title: 'File' });
      const title = toastRoot('file')!.querySelector('h2')!;
      const heard = listenForAnnouncements();
      for (const display of [box, 'inline']) {
        title.replaceChildren(
          ...['Balance', '100', 'USD'].map((text) => {
            const span = document.createElement('span');
            span.style.display = display;
            span.textContent = text;
            return span;
          }),
        );
        await flushMicrotasks();
      }
      expect(heard()).toEqual(['Balance 100 USD', 'Balance100USD']);
    },
  );

  describe.each(['high', 'low'] as const)('%s priority toast events', (priority) => {
    const file = {
      id: 'file',
      priority,
      timeout: 0,
      title: 'Upload failed',
      description: 'Disk full',
    };
    const rows = () => [...document.querySelectorAll('[aria-atomic="true"]')];
    const messages = () => rows().map((row) => row.textContent);

    test('the group stays readable outside the viewport before and after F6', async () => {
      const { manager } = await mountToasts();
      byId('toast-before').focus();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      manager.add(file);
      await nextTick();
      const root = toastRoot(file.id)!;
      expect(rows()).toHaveLength(1);
      expect(root).not.toHaveAttribute('aria-hidden');
      expect(root).toHaveAttribute('role', 'group');
      expect(root).not.toHaveAttribute('aria-modal');
      expect(root.closest('[aria-live]')).toBe(null);
      expect(root).toHaveAccessibleName(file.title);
      expect(root).toHaveAccessibleDescription(file.description);
      expect(within(root).getByRole('button', { name: 'Close' })).toBeVisible();
      const checkLabels = async () => {
        expect(viewport().contains(document.activeElement)).toBe(false);
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const visible: Node[] = [];
        while (walker.nextNode()) {
          const parent = walker.currentNode.parentElement!;
          if (!parent.closest('[inert]') && !isInaccessible(parent))
            visible.push(walker.currentNode);
        }
        const nodes = server.browser === 'chromium' ? await chromiumNodes() : null;
        for (const text of [file.title, file.description]) {
          if (nodes) {
            const spoken = nodes.filter(
              (node) => node.role?.value === 'StaticText' && node.name?.value.includes(text),
            );
            expect(spoken).toHaveLength(1 + rows().length);
          }
          const labels = visible.filter((node) => node.textContent?.includes(text));
          expect(labels).toHaveLength(1 + rows().length);
          expect(labels.filter((node) => root.contains(node))).toHaveLength(1);
          for (const row of rows()) expect(labels.some((node) => row.contains(node))).toBe(true);
        }
      };
      await checkLabels();
      vi.advanceTimersByTime(1000);
      await nextTick();
      vi.useRealTimers();
      expect(rows()).toHaveLength(0);
      await checkLabels();
      await pressF6();
      expect(document.activeElement).toBe(viewport());
      await pressF6();
      expect(document.activeElement).toBe(byId('toast-before'));
      await checkLabels();
      manager.close(file.id);
      await waitFor(() => expect(root.isConnected).toBe(false));
      expect(within(document.body).queryByText(file.title)).toBe(null);
    });

    test('one temporary row for each add, repeat and edit in the same flush as another toast', async () => {
      const { manager } = await mountToasts();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const polite = document.querySelector('[aria-live="polite"]');
      const other = { ...file, id: 'other', title: 'Copy failed' };
      async function check(change: () => void, expected: string[]) {
        const previous = rows();
        const stop = listenForAnnouncements();
        change();
        await nextTick();
        expect(stop()).toEqual(expected);
        expect(messages()).toEqual(expected);
        for (const row of rows()) {
          expect(previous).not.toContain(row);
          expect(row).toHaveAttribute('role', priority === 'high' ? 'alert' : 'status');
          expect(isInaccessible(row)).toBe(false);
          expect(row.parentElement).toBe(priority === 'high' ? viewport().parentElement : polite);
        }
        vi.advanceTimersByTime(500);
      }
      for (let i = 0; i < 2; i++) {
        await check(() => {
          manager.add(file);
          manager.add(other);
        }, ['Upload failed Disk full', 'Copy failed Disk full']);
      }
      await check(() => {
        manager.update(file.id, { title: 'Retrying' });
        manager.update(other.id, { title: 'Copied', description: 'File saved' });
        manager.update(file.id, { title: 'Complete', description: 'Document saved' });
      }, ['Complete Document saved', 'Copied File saved']);
      const previous = rows();
      manager.update(file.id, { title: 'Complete' });
      await nextTick();
      expect(rows()).toEqual(previous);
      vi.advanceTimersByTime(500);
      await nextTick();
      expect(rows()).toHaveLength(0);
      expect(toastRoot(file.id)).toHaveTextContent('Document saved');
    });

    test('default slots supply both labels even when only the manager title exists', async () => {
      const list = reactive({ titleText: 'Card rejected', descriptionText: 'User 123' });
      const { manager } = await mountToasts({ list });
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      manager.add({ id: 'card', priority, timeout: 0, title: 'Payment OK' });
      await nextTick();
      expect(messages()).toEqual(['Card rejected User 123']);
      vi.advanceTimersByTime(1000);
      await nextTick();
      expect(rows()).toHaveLength(0);
      list.titleText = 'Card accepted';
      list.descriptionText = 'User 456';
      await waitFor(() => expect(messages()).toEqual(['Card accepted User 456']));
      const previous = rows();
      manager.update('card', { title: 'Ignored' });
      await nextTick();
      expect(rows()).toEqual(previous);
    });

    test('an element slot and its child supply the text after each render', async () => {
      const heading = reactive({ text: 'Ready' });
      const { exposed } = mount(ToastLabelSlots, {
        slots: { title: 'component', description: 'text' },
        heading,
      });
      await nextTick();
      const stop = listenForAnnouncements();
      (exposed.manager as Manager).add({ id: 'card', priority, timeout: 0 });
      await nextTick();
      expect(stop()).toEqual(['Ready Own description']);
      expect(messages()).toEqual(['Ready Own description']);
      heading.text = 'Saved';
      await waitFor(() => expect(messages()).toEqual(['Saved Own description']));
    });

    test('an edit that fills an empty element slot announces both labels together', async () => {
      const { exposed } = mount(ToastLabelSlots, {
        slots: { title: 'label', description: 'label' },
        heading: { text: '' },
      });
      const manager = exposed.manager as Manager;
      await added(manager, { ...file, description: '' });
      const heard = listenForAnnouncements();
      manager.update(file.id, { title: 'Success', description: 'Document saved' });
      await flushMicrotasks();
      expect(heard()).toEqual(['Success Document saved']);
    });

    test('an edit at the first mount after an expired add announces the new labels', async () => {
      const list = reactive({ withoutRoots: true });
      const { manager } = await mountToasts({ list });
      manager.add({ id: file.id, priority, title: 'Loading', timeout: 0 });
      await flushMicrotasks();
      const heard = listenForAnnouncements();
      list.withoutRoots = false;
      manager.update(file.id, { title: 'Success', description: 'Document saved' });
      await flushMicrotasks();
      expect(heard()).toEqual(['Success Document saved']);
    });

    test('a modal permits an add and a repeat during portal moves without replay', async () => {
      const from = portalHost();
      const to = portalHost();
      const portal = reactive({ to: from });
      const { manager } = await mountToasts({ portal });
      mount(PopoverParts, { root: { modal: true, defaultOpen: true }, close: {} });
      await waitFor(() => expect(to).toHaveAttribute('inert'));
      for (const destination of [to, from]) {
        // The polite container itself moves. Count the rows that enter it.
        const live =
          priority === 'low' ? document.querySelector('[aria-live="polite"]')! : destination;
        const heard = listenForAnnouncements(live);
        portal.to = destination;
        manager.add(file);
        await flushMicrotasks();
        expect(heard()).toEqual(['Upload failed Disk full']);
        expect(messages()).toEqual(['Upload failed Disk full']);
        expect(destination.contains(rows()[0])).toBe(true);
        expect(rows()[0].closest('[inert]')).toBe(null);
      }
      const extra = listenForAnnouncements();
      portal.to = to;
      await flushMicrotasks();
      await pressF6();
      manager.update(file.id, { timeout: 0 });
      await flushMicrotasks();
      expect(extra()).toEqual([]);
    });

    test.each([false, true])(
      'a modal follows a portal wrapper with defer=%s when the viewport keeps its parent',
      async (defer) => {
        const from = portalHost();
        const to = portalHost();
        const portal = reactive({ to: from, defer });
        const { manager } = await mountToasts({ portal, wrapped: true });
        await added(manager, file);
        mount(PopoverParts, { root: { modal: true, defaultOpen: true }, close: {} });
        await waitFor(() => expect(to).toHaveAttribute('inert'));
        await pressF6();
        expect(document.activeElement).toBe(viewport());
        const wrapper = viewport().parentElement;
        manager.update(file.id, { title: 'Edited' });
        portal.to = to;
        await flushMicrotasks();
        expect(viewport().parentElement).toBe(wrapper);
        expect(wrapper!.parentElement).toBe(to);
        expect(viewport().closest('[inert]')).toBe(null);
        expect(from).toHaveAttribute('inert');
        expect(document.activeElement).toBe(viewport());
        expect(messages()).toEqual(['Edited']);
      },
    );

    test('the first root after an expired add stays silent on a timeout update', async () => {
      const list = reactive({ withoutRoots: true });
      const { manager } = await mountToasts({ list });
      manager.add(file);
      await flushMicrotasks();
      expect(toastRoot(file.id)).toBe(null);
      const heard = listenForAnnouncements();
      list.withoutRoots = false;
      manager.update(file.id, { timeout: 0 });
      await flushMicrotasks();
      expect(toastRoot(file.id)).toHaveAccessibleName(file.title);
      expect(heard()).toEqual([]);
      manager.update(file.id, { title: 'Retry' });
      await nextTick();
      expect(messages()).toEqual(['Retry Disk full']);
      const repeat = listenForAnnouncements();
      manager.add({ ...file, title: 'Retry' });
      await nextTick();
      expect(repeat()).toEqual(['Retry Disk full']);
    });

    test('a remount of both element slots supplies a silent baseline', async () => {
      const slots = reactive({ title: 'label', description: 'label', withoutRoots: false });
      const { exposed } = mount(ToastLabelSlots, { slots, heading: { text: '' } });
      const manager = exposed.manager as Manager;
      await added(manager, file);
      for (const update of [false, true]) {
        slots.withoutRoots = true;
        await nextTick();
        expect(toastRoot(file.id)).toBe(null);
        const heard = listenForAnnouncements();
        slots.withoutRoots = false;
        if (update) manager.update(file.id, { timeout: 0 });
        await flushMicrotasks();
        expect(toastRoot(file.id)).toHaveAccessibleDescription(file.description);
        expect(heard()).toEqual([]);
      }
    });

    test('each slot edit in its own flush gets a row', async () => {
      const list = reactive({ titleText: 'A' });
      const { manager } = await mountToasts({ list });
      await added(manager, file);
      const heard = listenForAnnouncements();
      for (const text of ['B', 'C']) {
        list.titleText = text;
        await nextTick();
        expect(toastRoot(file.id)!.querySelector('h2')).toHaveTextContent(text);
      }
      await flushMicrotasks();
      expect(heard()).toEqual(['B Disk full', 'C Disk full']);
    });

    test('a shadow portal announces adds, repeats and edits beside its viewport', async () => {
      const shadow = portalHost().attachShadow({ mode: 'open' });
      const { manager } = await mountToasts({ portal: { to: shadow } });
      const heard = listenForAnnouncements(shadow);
      manager.add(file);
      await nextTick();
      manager.add(file);
      await nextTick();
      manager.update(file.id, { title: 'Changed' });
      await nextTick();
      expect(shadow.querySelector('[role="group"]')).toHaveTextContent('Changed');
      expect(heard()).toEqual([
        'Upload failed Disk full',
        'Upload failed Disk full',
        'Changed Disk full',
      ]);
    });

    test('a deferred portal enabled in place keeps focus and announces only at the destination', async () => {
      const portal = reactive({ to: 'body', disabled: true, defer: true });
      const { manager } = await mountToasts({ portal });
      await added(manager, file);
      await focusViewport();
      const from = viewport().parentElement!;
      const live = priority === 'low' ? from.querySelector('[aria-live="polite"]')! : document.body;
      const heard = listenForAnnouncements(live);
      portal.disabled = false;
      manager.update(file.id, { title: 'Edited' });
      await flushMicrotasks();
      expect(viewport().parentElement).toBe(document.body);
      expect(from.querySelector('[aria-atomic]')).toBe(null);
      expect(heard()).toEqual(['Edited Disk full']);
      expect(messages()).toEqual(['Edited Disk full']);
      expect(document.activeElement).toBe(viewport());
    });

    test('a deferred move announces both edits in consecutive updates at the destination', async () => {
      const from = portalHost();
      const to = portalHost();
      const portal = reactive({ to: from, defer: true });
      const { manager } = await mountToasts({ portal });
      await added(manager, file);
      const live = priority === 'low' ? from.querySelector('[aria-live="polite"]')! : to;
      const heard = listenForAnnouncements(live);
      portal.to = to;
      manager.update(file.id, { title: 'Edited' });
      await nextTick();
      manager.update(file.id, { title: 'Retried' });
      await flushMicrotasks();
      expect(heard()).toEqual(['Edited Disk full', 'Retried Disk full']);
      expect(messages()).toEqual(['Retried Disk full']);
      expect(to.contains(rows()[0])).toBe(true);
    });

    test.each([false, true])(
      'a deferred move preserves the edit before a priority change with another edit=%s',
      async (edit) => {
        const portal = reactive({ to: portalHost(), defer: true });
        const { manager } = await mountToasts({ portal });
        await added(manager, file);
        const to = portalHost();
        const inserted: Element[] = [];
        const observer = new MutationObserver((records) => {
          for (const { addedNodes } of records) {
            for (const node of addedNodes) {
              if (node instanceof Element && node.matches('[aria-atomic="true"]'))
                inserted.push(node);
            }
          }
        });
        observer.observe(to, { childList: true, subtree: true });
        onTestFinished(() => observer.disconnect());
        portal.to = to;
        manager.update(file.id, { title: 'Edited' });
        await nextTick();
        expect(toastRoot(file.id)).toHaveTextContent('Edited');
        manager.update(file.id, {
          priority: priority === 'high' ? 'low' : 'high',
          ...(edit && { title: 'Retried' }),
        });
        await flushMicrotasks();
        expect(inserted.map((row) => row.textContent)).toEqual(
          edit ? ['Edited Disk full', 'Retried Disk full'] : ['Edited Disk full'],
        );
        expect(inserted[0]).toHaveAttribute('role', priority === 'high' ? 'alert' : 'status');
        if (edit)
          expect(inserted[1]).toHaveAttribute('role', priority === 'high' ? 'status' : 'alert');
        expect(messages()).toEqual(edit ? ['Retried Disk full'] : []);
      },
    );

    test('a portal move sends only the next edit to the new target', async () => {
      const from = portalHost();
      const to = portalHost();
      const portal = reactive({ to: from });
      const { manager } = await mountToasts({ portal });
      await added(manager, file);
      expect(from.querySelector('[aria-atomic]')).toBeInTheDocument();
      portal.to = to;
      await nextTick();
      from.remove();
      expect(to.querySelector('[role="region"]')).toBeInTheDocument();
      expect(to.querySelector('[aria-atomic]')).toBe(null);
      manager.update(file.id, { title: 'Changed' });
      await nextTick();
      expect(to.querySelector('[aria-atomic]')).toHaveTextContent('Changed Disk full');
      expect(from.querySelector('[aria-atomic]')).toBe(null);
    });

    test('a modal keeps the shadow portal and its live region available', async () => {
      const host = portalHost();
      const shadow = host.attachShadow({ mode: 'open' });
      const { manager } = await mountToasts({ portal: { to: shadow } });
      if (priority === 'high') manager.add(file);
      await nextTick();
      mount(PopoverParts, { root: { modal: true, defaultOpen: true }, close: {} });
      await waitFor(() => expect(byId('toast-before').closest('[inert]')).not.toBe(null));
      if (priority === 'low') manager.add(file);
      await nextTick();
      expect(host.closest('[inert]')).toBe(null);
      expect(shadow.querySelector('[role="group"]')!.closest('[inert]')).toBe(null);
      const role = priority === 'high' ? 'alert' : 'status';
      const row = shadow.querySelector(`[role="${role}"]`)!;
      expect(row).toHaveTextContent('Upload failed Disk full');
      expect(row.closest('[inert]')).toBe(null);
      if (server.browser === 'chromium') {
        expect((await chromiumNodes()).some((node) => node.role?.value === role)).toBe(true);
      }
    });

    test('a modal follows the portal and hides the old container again', async () => {
      const from = portalHost();
      const sibling = from.appendChild(document.createElement('button'));
      const to = portalHost();
      const portal = reactive({ to: from });
      const { manager } = await mountToasts({ portal });
      const modal = mount(PopoverParts, { root: { modal: true, defaultOpen: true }, close: {} });
      await waitFor(() => expect(to).toHaveAttribute('inert'));
      expect(sibling).toHaveAttribute('inert');
      portal.to = to;
      await flushMicrotasks();
      expect(viewport().parentElement).toBe(to);
      expect(viewport().closest('[inert]')).toBe(null);
      expect(from).toHaveAttribute('inert');
      expect(sibling).not.toHaveAttribute('inert');
      await added(manager, file);
      expect(rows()[0].closest('[inert]')).toBe(null);
      expect(toastRoot(file.id)!.closest('[inert]')).toBe(null);
      await pressF6();
      expect(document.activeElement).toBe(viewport());
      modal.unmount();
      await nextTick();
      expect(from).not.toHaveAttribute('inert');
      expect(to).not.toHaveAttribute('inert');
    });

    test('only exposed label text enters a row when details open and close', async () => {
      const { manager } = await mountToasts({ list: { description: { as: 'div' } } });
      await added(manager, { ...file, description: ToastDetails });
      const details = toastRoot(file.id)!.querySelector('details')!;
      expect(messages()).toEqual(['Upload failed Reason']);
      details.open = true;
      await flushMicrotasks();
      expect(messages()).toEqual(['Upload failed Reason Disk full']);
      details.open = false;
      await flushMicrotasks();
      expect(messages()).toEqual(['Upload failed Reason']);
    });

    test('the row has only text and Shift+Tab reaches the only link in the group', async () => {
      const { manager } = await mountToasts({ inPlace: true });
      await added(manager, { ...file, title: 0, description: ToastLink });
      const link = toastRoot(file.id)!.querySelector('a')!;
      const [row] = rows();
      byId('toast-after').focus();
      // WebKit on macOS needs Option to include links in the tab order.
      await userEvent.keyboard(
        server.browser === 'webkit' ? '{Alt>}{Shift>}{Tab}{/Shift}{/Alt}' : '{Shift>}{Tab}{/Shift}',
      );
      expect(document.activeElement).toBe(link);
      expect(document.querySelectorAll('a')).toHaveLength(1);
      expect(row.childElementCount).toBe(0);
      expect(row.textContent).toBe('0 Read details');
      link.textContent = 'Step two';
      await waitFor(() => expect(messages()).toEqual(['0 Read Step two']));
    });

    test.each(['withoutRoots', 'withoutViewport'])(
      'teardown with %s retires the row without replay',
      async (part) => {
        const list = reactive({ [part]: false });
        const { manager } = await mountToasts({ list });
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        manager.add(file);
        await nextTick();
        expect(rows()).toHaveLength(1);
        list[part] = true;
        await nextTick();
        expect(rows()).toHaveLength(0);
        vi.advanceTimersByTime(1300);
        list[part] = false;
        await nextTick();
        expect(toastRoot(file.id)).toBeInTheDocument();
        expect(rows()).toHaveLength(0);
        manager.add(file);
        await nextTick();
        expect(rows()).toHaveLength(1);
        list[part] = true;
        await nextTick();
        manager.add(file);
        await nextTick();
        list[part] = false;
        await nextTick();
        expect(rows()).toHaveLength(0);
      },
    );

    test('an edit survives focus exit before the render', async () => {
      const { manager } = await mountToasts();
      await added(manager, file);
      byId('toast-before').focus();
      await pressF6();
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(toastRoot(file.id));
      const stop = listenForAnnouncements();
      manager.update(file.id, { title: 'Retrying' });
      byId('toast-before').focus();
      await nextTick();
      expect(stop()).toEqual(['Retrying Disk full']);
      expect(messages()).toEqual(['Retrying Disk full']);
    });

    test.each([false, true])(
      'a repeat in the focused viewport makes one row with keyedByUpdate=%s',
      async (keyedByUpdate) => {
        const { manager } = await mountToasts({
          list: { keyedByUpdate, group: { duration: 200 } },
        });
        await added(manager, file);
        byId('toast-before').focus();
        await pressF6();
        const stop = listenForAnnouncements();
        manager.add(file);
        await nextTick();
        expect(stop()).toEqual(['Upload failed Disk full']);
        expect(messages()).toEqual(['Upload failed Disk full']);
        expect(viewport()).not.toHaveAttribute('aria-live');
        const [repeat] = rows();
        manager.update(file.id, { title: 'Recovered' });
        await nextTick();
        expect(messages()).toEqual(['Recovered Disk full']);
        expect(repeat.isConnected).toBe(false);
      },
    );

    test.each(['file', undefined])(
      'the last close(%s) after F6 gives the focus back, or leaves it on no element when the origin is disabled',
      async (id) => {
        const { manager } = await mountToasts();
        const origin = byId('toast-before') as HTMLInputElement;
        for (const disabled of [false, true]) {
          await added(manager, file);
          origin.focus();
          await pressF6();
          if (disabled) await userEvent.keyboard('{Tab}');
          origin.disabled = disabled;
          manager.close(id);
          await nextTick();
          expect(document.activeElement).toBe(disabled ? document.body : origin);
        }
      },
    );
  });

  test('a high priority group stays readable outside the tab order and its alert is beside the viewport', async () => {
    const { manager } = await mountToasts();
    await added(manager, {
      id: 'a',
      title: 'Alert',
      description: 'Now',
      priority: 'high',
      actionProps: { children: 'Undo' },
    });
    const root = toastRoot('a')!;
    const [action, close] = root.querySelectorAll('button');
    expect(root).toHaveAttribute('role', 'group');
    expect(root).not.toHaveAttribute('aria-hidden');
    for (const element of [root, action, close]) expect(element).toHaveAttribute('tabindex', '-1');
    await waitFor(() => expect(document.querySelector('[role="alert"]')).not.toBe(null));
    const alert = document.querySelector('[role="alert"]')!;
    expect(alert.parentElement).toBe(viewport().parentElement);
    expect(alert).toHaveAttribute('aria-atomic', 'true');
    expect(alert.textContent).toBe('Alert Now');
    byId('toast-before').focus();
    await pressF6();
    await userEvent.keyboard('{Tab}');
    await waitFor(() => expect(root).not.toHaveAttribute('aria-hidden'));
    expect(root).toHaveAttribute('tabindex', '0');
    expect(action).not.toHaveAttribute('tabindex');
    expect(close).not.toHaveAttribute('tabindex');
    expect(document.querySelector('[role="alert"]')).toBe(null);
  });

  test('a close of a toast of high priority removes its alert', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'Alert', priority: 'high' });
    await waitFor(() => expect(document.querySelector('[role="alert"]')).not.toBe(null));
    expect(toastRoot('a')).not.toHaveAttribute('aria-modal');
    manager.close('a');
    await waitFor(() => expect(document.querySelector('[role="alert"]')).toBe(null));
  });

  describe('the alerts of a toast of high priority', () => {
    const save = { id: 'save', title: 'Save failed', priority: 'high', timeout: 0 } as const;
    const alerts = () => [...document.querySelectorAll('[role="alert"]')];

    async function mountToast(toast: Props = save) {
      const { manager } = await mountToasts();
      await added(manager, toast);
      await waitFor(() => expect(alerts()).toHaveLength(1));
      return manager;
    }

    async function announcedBy(change: () => void) {
      const stop = listenForAnnouncements();
      change();
      await nextTick();
      return stop();
    }

    test.each([
      { name: 'the same text', again: {}, heard: 'Save failed' },
      { name: 'another text', again: { title: 'Timed out' }, heard: 'Timed out' },
    ])(
      'an add with $name and the id of the open toast is announced once, in a new alert that no other toast gets, each time',
      async ({ again, heard }) => {
        const manager = await mountToast();
        manager.add({ id: 'other', title: 'Other', priority: 'high', timeout: 0 });
        await waitFor(() => expect(alerts()).toHaveLength(2));
        const other = alerts().find((alert) => alert.textContent === 'Other');
        for (let count = 0; count < 2; count += 1) {
          expect(await announcedBy(() => manager.add({ ...save, ...again }))).toEqual([heard]);
          expect(alerts()).toHaveLength(2);
          expect(alerts()).toContain(other);
        }
      },
    );

    test.each([
      { name: 'the same text', again: {}, heard: 'Save failed' },
      { name: 'another text', again: { title: 'Timed out' }, heard: 'Timed out' },
      {
        name: 'another description',
        again: { description: 'Try again' },
        heard: 'Try again',
      },
    ])(
      'an add with $name and the id of the open toast is announced once while the focus is in the viewport, and a new toast is announced once',
      async ({ again, heard }) => {
        const manager = await mountToast();
        await focusViewport();
        expect(alerts()).toHaveLength(0);
        const announced = await announcedBy(() => manager.add({ ...save, ...again }));
        expect(announced).toHaveLength(1);
        expect(announced[0]).toContain(heard);
        expect(alerts()).toHaveLength(1);
        expect(
          await announcedBy(() =>
            manager.add({ id: 'saved', title: 'Saved', priority: 'high', timeout: 0 }),
          ),
        ).toEqual(['Saved']);
      },
    );

    test.each([
      { name: 'component', label: SaveFailed, replacement: { ...SaveFailed } },
      ...vnodeLabelCases({
        name: 'function',
        label: () => 'Save failed',
        replacement: () => 'Save failed',
      }),
    ])(
      'an add with focus in the viewport produces one alert with the same $name and with another $name',
      async ({ label, replacement }) => {
        const manager = await mountToast(reactive({ ...save, title: label }));
        await focusViewport();
        expect(await announcedBy(() => manager.add({ ...save, title: label }))).toEqual([
          'Save failed',
        ]);
        expect(alerts()).toHaveLength(1);
        expect(await announcedBy(() => manager.add({ ...save, title: replacement }))).toEqual([
          'Save failed',
        ]);
        expect(alerts()).toHaveLength(1);
      },
    );

    test('an update between raw and reactive labels keeps the same alert silent', async () => {
      const labels = { title: SaveFailed, description: SavedDescription };
      const manager = await mountToast(reactive({ ...save, ...labels }));
      const [alert] = alerts();
      for (const next of [labels, reactive(labels)]) {
        expect(await announcedBy(() => manager.update('save', next))).toEqual([]);
        expect(alerts()[0]).toBe(alert);
      }
    });

    test('an update that changes the text after an add in the viewport is announced once, and the alert of the add goes', async () => {
      const manager = await mountToast();
      await focusViewport();
      manager.add({ ...save });
      await nextTick();
      expect(alerts()).toHaveLength(1);
      const [first] = alerts();
      const announced = await announcedBy(() => manager.update('save', { title: 'Timed out' }));
      expect(announced).toHaveLength(1);
      expect(announced[0]).toContain('Timed out');
      expect(alerts()).toHaveLength(1);
      expect(alerts()).not.toContain(first);
    });

    test.each([
      { name: 'outside', focused: false },
      { name: 'in', focused: true },
    ])(
      'an update announces nothing when it changes no text, and the new title once, with the focus $name the viewport',
      async ({ focused }) => {
        const manager = await mountToast();
        if (focused) await focusViewport();
        expect(
          await announcedBy(() =>
            manager.update('save', { type: 'error', data: { note: 'again' }, timeout: 0 }),
          ),
        ).toEqual([]);
        const [heard] = await announcedBy(() => manager.update('save', { title: 'Timed out' }));
        expect(heard).toContain('Timed out');
      },
    );

    test('the toast keeps its element, its action and the focus in it', async () => {
      const onClick = vi.fn();
      const { manager } = await mountToasts();
      const retry = { ...save, actionProps: { children: 'Retry', onClick } };
      await added(manager, retry);
      const root = toastRoot('save')!;
      const action = root.querySelector('button')!;
      await focusViewport();
      action.focus();
      manager.add(retry);
      await nextTick();
      expect(toastRoot('save')).toBe(root);
      expect(root.querySelector('button')).toBe(action);
      expect(document.activeElement).toBe(action);
      action.click();
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    test('an alert that an add made goes when the focus comes into the viewport; an alert that an add made in the viewport stays when the focus moves in the viewport and when it leaves, and goes when the focus comes in again', async () => {
      const manager = await mountToast();
      manager.add({ ...save });
      await nextTick();
      expect(alerts()).toHaveLength(1);
      await focusViewport();
      await waitFor(() => expect(alerts()).toHaveLength(0));
      manager.add({ ...save });
      await nextTick();
      const [row] = alerts();
      expect(row).toBeDefined();
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(toastRoot('save'));
      manager.update('save', { data: { note: 'again' } });
      await nextTick();
      expect(alerts()).toEqual([row]);
      expect(
        await announcedBy(() => {
          byId('toast-after').focus();
        }),
      ).toEqual([]);
      await waitFor(() => expect(toastRoot('save')).not.toHaveAttribute('aria-hidden'));
      expect(alerts()).toEqual([row]);
      await focusViewport();
      await waitFor(() => expect(alerts()).toHaveLength(0));
    });

    test('a toast that closes and that an add makes again while the focus is in the viewport is announced once', async () => {
      const manager = await mountToast();
      // A viewport with no toast has no focus state.
      manager.add({ id: 'other', title: 'Other', timeout: 0 });
      await focusViewport();
      manager.add({ ...save });
      await nextTick();
      expect(alerts()).toHaveLength(1);
      manager.close('save');
      await waitFor(() => expect(toastRoot('save')).toBe(null));
      expect(await announcedBy(() => manager.add({ ...save }))).toEqual(['Save failed']);
    });

    async function leaveViewport() {
      byId('toast-after').focus();
      await waitFor(() => expect(viewport()).toHaveAttribute('tabindex', '0'));
    }

    test('a focus that comes into the viewport and goes out again announces no open toast again, each time', async () => {
      const manager = await mountToast();
      manager.add({ id: 'other', title: 'Other', priority: 'high', timeout: 0 });
      await waitFor(() => expect(alerts()).toHaveLength(2));
      for (let count = 0; count < 2; count += 1) {
        await focusViewport();
        await waitFor(() => expect(alerts()).toHaveLength(0));
        const stop = listenForAnnouncements();
        await leaveViewport();
        expect(stop()).toEqual([]);
        expect(alerts()).toHaveLength(0);
        expect(toastRoot('save')).not.toHaveAttribute('aria-hidden');
      }
    });

    test('a toast that comes while the focus is in the viewport is announced once, and not again when the focus leaves', async () => {
      const manager = await mountToast();
      await focusViewport();
      expect(
        await announcedBy(() =>
          manager.add({ id: 'saved', title: 'Saved', priority: 'high', timeout: 0 }),
        ),
      ).toEqual(['Saved']);
      const stop = listenForAnnouncements();
      await leaveViewport();
      expect(stop()).toEqual([]);
      expect(alerts().map((row) => row.textContent)).toEqual(['Saved']);
      expect(toastRoot('saved')).not.toHaveAttribute('aria-hidden');
    });

    test('after the focus went into the viewport and out again, an update that changes the text and an add with the id of the open toast are each announced once', async () => {
      const manager = await mountToast();
      await focusViewport();
      await leaveViewport();
      expect(alerts()).toHaveLength(0);
      expect(await announcedBy(() => manager.update('save', { type: 'error' }))).toEqual([]);
      expect(await announcedBy(() => manager.update('save', { title: 'Timed out' }))).toEqual([
        'Timed out',
      ]);
      expect(alerts()).toHaveLength(1);
      expect(await announcedBy(() => manager.add({ ...save, title: 'Timed out' }))).toEqual([
        'Timed out',
      ]);
      expect(alerts()).toHaveLength(1);
    });

    /** A press on the toast gives its root the focus, with no `:focus-visible` focus in the viewport. */
    async function pressToast(id: string) {
      style('[data-id] { padding: 40px }');
      const root = toastRoot(id)!;
      await userEvent.click(root, { position: { x: 5, y: 5 } });
      expect(document.activeElement).toBe(root);
      await waitFor(() => expect(root).not.toHaveAttribute('aria-hidden'));
      expect(viewport()).toHaveAttribute('tabindex', '0');
    }

    test.each([
      {
        name: 'an update',
        change: (manager: Manager) => manager.update('save', { title: 'Timed out' }),
      },
      {
        name: 'an add with the id of the toast',
        change: (manager: Manager) => manager.add({ ...save, title: 'Timed out' }),
      },
    ])(
      'a change of the text of a toast that a press gave the focus is announced once, by $name, in a fresh alert',
      async ({ change }) => {
        const manager = await mountToast();
        await pressToast('save');
        const announced = await announcedBy(() => change(manager));
        expect(announced).toHaveLength(1);
        expect(announced[0]).toContain('Timed out');
        expect(alerts().map((row) => row.textContent)).toEqual(['Timed out']);
        expect(await announcedBy(() => manager.add({ ...save, title: 'Timed out' }))).toEqual([
          'Timed out',
        ]);
        expect(alerts()).toHaveLength(1);
      },
    );

    test('while a press keeps the focus in a toast, an add and a change of the text of another toast are each announced once, in its own alert', async () => {
      const manager = await mountToast();
      await pressToast('save');
      expect(
        await announcedBy(() =>
          manager.add({ id: 'other', title: 'Other', priority: 'high', timeout: 0 }),
        ),
      ).toEqual(['Other']);
      expect(toastRoot('other')).not.toHaveAttribute('aria-hidden');
      expect(await announcedBy(() => manager.update('other', { title: 'Another' }))).toEqual([
        'Another',
      ]);
      expect(await announcedBy(() => manager.add({ id: 'other', title: 'Again' }))).toEqual([
        'Again',
      ]);
      expect(document.activeElement).toBe(toastRoot('save'));
      expect(alerts().map((alert) => alert.textContent)).toEqual(['Again']);
    });

    test('when the press focus leaves the toast, nothing is announced again and the alerts of the other toasts stay; a change of the text is then announced once', async () => {
      const manager = await mountToast();
      manager.add({ id: 'other', title: 'Other', priority: 'high', timeout: 0 });
      await waitFor(() => expect(alerts()).toHaveLength(2));
      const other = alerts().find((row) => row.textContent === 'Other');
      await pressToast('save');
      expect(alerts()).toEqual([other]);
      manager.update('save', { title: 'Timed out' });
      await nextTick();
      const edited = alerts().find((row) => row.textContent === 'Timed out');
      expect(edited).toBeDefined();
      const stop = listenForAnnouncements();
      byId('toast-after').focus();
      await waitFor(() => expect(toastRoot('save')).not.toHaveAttribute('aria-hidden'));
      expect(stop()).toEqual([]);
      expect(alerts()).toEqual([other, edited]);
      expect(await announcedBy(() => manager.update('save', { title: 'Saved again' }))).toEqual([
        'Saved again',
      ]);
      expect(alerts()).toHaveLength(2);
    });

    test('a change of the text of a toast that a press gave the focus is announced once when its root mounts again at the update', async () => {
      const { manager } = await mountToasts({ list: { keyedByUpdate: true } });
      await added(manager, save);
      await waitFor(() => expect(alerts()).toHaveLength(1));
      const root = toastRoot('save')!;
      await pressToast('save');
      const stop = listenForAnnouncements();
      manager.update('save', { title: 'Timed out' });
      await waitFor(() => expect(alerts()).toHaveLength(1));
      await waitFor(() => expect(root.isConnected).toBe(false));
      expect(toastRoot('save')).not.toHaveAttribute('aria-hidden');
      expect(stop()).toEqual(['Timed out']);
    });

    test('a change of the text of a toast that a press gave the focus is announced once, each time, when the update removes the control with the focus', async () => {
      const manager = await mountToast({ ...save, actionProps: { children: 'Retry' } });
      await pressToast('save');
      const action = toastRoot('save')!.querySelector('button')!;
      action.focus();
      for (const title of ['Retrying', 'Retrying again']) {
        const stop = listenForAnnouncements();
        manager.update('save', { title, actionProps: undefined });
        await nextTick();
        expect(stop()).toEqual([title]);
      }
      expect(action.isConnected).toBe(false);
    });

    test('a root that unmounts while the press focus is in it leaves no press focus: a change of the text through a new root is announced once', async () => {
      const list = reactive<Props>({ withoutRoots: false });
      const { manager } = await mountToasts({ list });
      await added(manager, save);
      await pressToast('save');
      list.withoutRoots = true;
      await waitFor(() => expect(toastRoot('save')).toBe(null));
      list.withoutRoots = false;
      await waitFor(() => expect(toastRoot('save')).not.toHaveAttribute('aria-hidden'));
      expect(await announcedBy(() => manager.update('save', { title: 'Timed out' }))).toEqual([
        'Timed out',
      ]);
    });

    test('a toast of low priority gets no alert, at an add, an add with its id and an update', async () => {
      const { manager } = await mountToasts();
      await added(manager, { id: 'low', title: 'Low' });
      manager.add({ id: 'low', title: 'Low' });
      manager.update('low', { title: 'Lower' });
      await nextTick();
      expect(alerts()).toHaveLength(0);
    });

    test('an update that changes only the priority announces nothing and gives no alert', async () => {
      const manager = await mountToast();
      await added(manager, { id: 'low', title: 'Low' });
      expect(await announcedBy(() => manager.update('low', { priority: 'high' }))).toEqual([]);
      for (const priority of ['low', 'high'] as const) {
        expect(await announcedBy(() => manager.update('save', { priority }))).toEqual([]);
      }
      expect(alerts()).toHaveLength(0);
    });

    test('the viewport is a landmark with a name, and F6 brings the focus to it after the focus left it; each open toast is then reachable and not `aria-hidden`', async () => {
      const { manager } = await mountToasts({
        list: { viewport: { 'aria-label': 'Notifications' } },
      });
      await added(
        manager,
        { id: 'a', title: 'A', priority: 'high' },
        { id: 'b', title: 'B', priority: 'high' },
      );
      expect(document.querySelector('[role="region"][aria-label="Notifications"]')).toBe(
        viewport(),
      );
      for (let count = 0; count < 2; count += 1) {
        byId('toast-before').focus();
        await pressF6();
        expect(document.activeElement).toBe(viewport());
        expect(viewport()).toHaveAccessibleName('Notifications');
        for (const id of ['a', 'b']) {
          await waitFor(() => expect(toastRoot(id)).not.toHaveAttribute('aria-hidden'));
          expect(toastRoot(id)).toHaveAttribute('tabindex', '0');
        }
        await userEvent.keyboard('{Tab}');
        expect(document.activeElement).toBe(toastRoot('b'));
        await leaveViewport();
        for (const id of ['a', 'b']) expect(toastRoot(id)).not.toHaveAttribute('aria-hidden');
      }
    });
  });

  test('Close stays readable with no tab stop while the stack is collapsed and the focus is not in its toast; Tab reaches it from its toast', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    const close = toastRoot('a')!.querySelector('button')!;
    expect(close).not.toHaveAttribute('aria-hidden');
    expect(close).toHaveAttribute('tabindex', '-1');
    close.focus();
    await nextTick();
    expect(close).not.toHaveAttribute('aria-hidden');
    expect(close).not.toHaveAttribute('tabindex');
    byId('toast-after').focus();
    await waitFor(() => expect(close).toHaveAttribute('tabindex', '-1'));
    await userEvent.keyboard('{Tab}{Tab}');
    expect(document.activeElement).toBe(close);
  });

  test('VUE-232: a press in a toast of a collapsed stack gives its Close a tab stop, so Tab reaches it', async () => {
    style('[data-id] { padding: 40px }');
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    const root = toastRoot('a')!;
    const close = root.querySelector('button')!;
    await userEvent.click(root, { position: { x: 5, y: 5 } });
    expect(document.activeElement).toBe(root);
    await userEvent.hover(byId('toast-before'));
    await waitFor(() => expect(viewport()).not.toHaveAttribute('data-expanded'));
    expect(close).not.toHaveAttribute('aria-hidden');
    expect(close).not.toHaveAttribute('tabindex');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(close);
  });

  test('VUE-232: axe-core finds no element under `aria-hidden` that has a tab stop, in a collapsed stack and in an expanded stack with a toast of high priority', async () => {
    const { manager } = await mountToasts();
    await added(
      manager,
      { id: 'a', title: 'A', actionProps: { children: 'Undo' } },
      { id: 'b', title: 'B', priority: 'high', actionProps: { children: 'Undo' } },
    );
    const results = async () => {
      const { violations, incomplete } = await axe.run(viewport(), {
        runOnly: ['aria-hidden-focus'],
      });
      return [...violations, ...incomplete].flatMap((rule) => rule.nodes.map((node) => node.html));
    };
    expect(await results()).toEqual([]);
    await userEvent.hover(toastRoot('a')!);
    await waitFor(() => expect(viewport()).toHaveAttribute('data-expanded'));
    expect(await results()).toEqual([]);
  });

  test('a viewport that mounts under an open modal stays in use without a live region', async () => {
    const list = reactive({ withoutViewport: true });
    const { manager } = await mountToasts({ inPlace: true, list });
    mount(PopoverParts, { root: { modal: true, defaultOpen: true }, close: {} });
    await waitFor(() => expect(byId('toast-before').closest('[inert]')).not.toBe(null));
    list.withoutViewport = false;
    await nextTick();
    expect(viewport().closest('[inert]')).toBe(null);
    expect(viewport()).not.toHaveAttribute('aria-live');
    await added(manager, { id: 'a', title: 'Ready' });
    expect(document.querySelector('[role="status"]')!.closest('[inert]')).toBe(null);
  });

  test('under a modal popup, a viewport deep in the application has no inert ancestor, and the rest of the application is inert', async () => {
    const { manager } = await mountToasts({ inPlace: true });
    await added(manager, { id: 'a', title: 'A' });
    const { exposed } = mount(PopoverParts, {
      root: { modal: true, defaultOpen: true },
      close: {},
    });
    expect(exposed).toBeTruthy();
    await waitFor(() => expect(byId('toast-before')).toHaveAttribute('inert'));
    expect(viewport().closest('[inert]')).toBe(null);
  });

  test('an alert that comes while a modal popup is open has no inert ancestor, also after a second popup opens', async () => {
    const { manager } = await mountToasts();
    mount(PopoverParts, { root: { modal: true, defaultOpen: true }, close: {}, nested: {} });
    await waitFor(() => expect(byId('toast-before').closest('[inert]')).not.toBe(null));
    await added(manager, { id: 'a', title: 'Alert', priority: 'high' });
    await waitFor(() => expect(document.querySelector('[role="alert"]')).not.toBe(null));
    const alert = document.querySelector('[role="alert"]')!;
    expect(alert.closest('[inert]')).toBe(null);
    await userEvent.click(document.querySelector('[data-key="nested"]')!);
    await waitFor(() =>
      expect(document.querySelector('[data-testid="nested-popup"]')).not.toBe(null),
    );
    await nextTick();
    expect(alert.closest('[inert]')).toBe(null);
    expect(viewport().closest('[inert]')).toBe(null);
  });
});

describe('a toast above a popup', () => {
  const ABOVE = 'position: fixed; right: 0; bottom: 0; z-index: 10';
  const open = { defaultOpen: true };
  interface PopupCase {
    name: string;
    fixture: Component;
    props: Props;
  }
  const keeps: PopupCase[] = [
    { name: 'Dialog', fixture: DialogParts, props: { root: open } },
    {
      name: "Dialog with modal 'trap-focus'",
      fixture: DialogParts,
      props: { root: { ...open, modal: 'trap-focus' } },
    },
    { name: 'Drawer', fixture: DrawerParts, props: { root: open } },
    {
      name: "Drawer with modal 'trap-focus'",
      fixture: DrawerParts,
      props: { root: { ...open, modal: 'trap-focus' } },
    },
  ];
  const closes: PopupCase[] = [
    {
      name: 'Dialog with modal false',
      fixture: DialogParts,
      props: { root: { ...open, modal: false } },
    },
    {
      name: 'Popover with modal true',
      fixture: PopoverParts,
      props: { root: { ...open, modal: true }, close: {} },
    },
  ];
  const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');

  /**
   * The viewport mounts before the popup opens, so the layer does not treat it as an added element.
   */
  async function mountOver({ fixture, props }: PopupCase) {
    const { manager } = await mountToasts({ list: { viewport: { style: ABOVE } } });
    mount(fixture, props);
    await waitFor(() => expect(popup()).not.toBe(null));
    const actions: string[] = [];
    await added(manager, {
      id: 'a',
      title: 'A',
      actionProps: { children: 'Undo', onClick: () => actions.push('undo') },
    });
    const root = toastRoot('a')!;
    const [action, close] = root.querySelectorAll<HTMLElement>('button') as unknown as [
      HTMLElement,
      HTMLElement,
    ];
    for (const part of [root, action, close]) {
      const { clientX, clientY } = clientCenter(part);
      expect(part.contains(document.elementFromPoint(clientX, clientY))).toBe(true);
    }
    return { manager, actions, root, action, close };
  }

  test.each(keeps)(
    '$name: a mouse press on the action, on the body and on Close of a toast above it closes only the toast',
    async (popupCase) => {
      const { manager, actions, root, action, close } = await mountOver(popupCase);
      await userEvent.click(action);
      expect(actions).toEqual(['undo']);
      await userEvent.click(root, { position: { x: 4, y: 4 } });
      await userEvent.click(close);
      expect(manager.toasts.value).toEqual([]);
      await wait(50);
      expect(popup()).not.toBe(null);
    },
  );

  test.each(keeps)('$name: a touch on a toast above it closes nothing', async (popupCase) => {
    const { manager, action, close } = await mountOver(popupCase);
    for (const part of [action, close]) {
      const touch = { pointerType: 'touch', isPrimary: true, ...clientCenter(part) };
      await firePointer.down(part, { ...touch, timeStamp: 1000 });
      await firePointer.up(part, { ...touch, timeStamp: 1100 });
    }
    await wait(50);
    expect(popup()).not.toBe(null);
    expect(manager.toasts.value).toHaveLength(1);
  });

  test.skipIf(server.browser !== 'chromium').each(keeps)(
    '$name: a real tap on the action, on the body and on Close of a toast above it closes only the toast',
    async (popupCase) => {
      const { manager, actions, root, action, close } = await mountOver(popupCase);
      const center = (part: HTMLElement) => {
        const { clientX, clientY } = clientCenter(part);
        return { x: clientX, y: clientY };
      };
      const bodyRect = root.getBoundingClientRect();
      const bodyPoint = { x: bodyRect.left + 4, y: bodyRect.top + 4 };
      await touchDrag(center(action), center(action), 0);
      await waitFor(() => expect(actions).toEqual(['undo']));
      await touchDrag(bodyPoint, bodyPoint, 0);
      await touchDrag(center(close), center(close), 0);
      await waitFor(() => expect(manager.toasts.value).toEqual([]));
      await wait(50);
      expect(popup()).not.toBe(null);
    },
  );

  test.each(keeps)(
    '$name: F6 moves the focus to the toast, Tab reaches Action and Close, and Enter or Space closes only the toast',
    async (popupCase) => {
      const { manager, actions, action, close } = await mountOver(popupCase);
      await pressF6();
      expect(document.activeElement).toBe(viewport());
      await userEvent.keyboard('{Tab}{Tab}');
      expect(document.activeElement).toBe(action);
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      expect(actions).toEqual(['undo', 'undo']);
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(close);
      await userEvent.keyboard('{Enter}');
      expect(manager.toasts.value).toEqual([]);
      await wait(50);
      expect(popup()).not.toBe(null);
    },
  );

  test.each(closes)(
    '$name: a mouse press on Close of a toast above it closes the toast and the popup',
    async (popupCase) => {
      const { manager, close } = await mountOver(popupCase);
      await userEvent.click(close);
      expect(manager.toasts.value).toEqual([]);
      await waitFor(() => expect(popup()).toBe(null));
    },
  );

  test('a popover in a modal dialog: a mouse press on Close of a toast above both closes the toast and the popover, and keeps the dialog open', async () => {
    const log: string[] = [];
    const { manager } = await mountToasts({ list: { viewport: { style: ABOVE } } });
    mount(DialogWithInnerPopup, {
      inner: 'popover',
      log: { add: (entry: string) => log.push(entry) },
    });
    const trigger = await waitFor(() => {
      const element = document.querySelector<HTMLElement>('[data-testid="trigger"]');
      expect(element).not.toBe(null);
      return element!;
    });
    await userEvent.click(trigger);
    await waitFor(() => expect(popup()).not.toBe(null));
    await added(manager, { id: 'a', title: 'A' });
    const close = toastRoot('a')!.querySelector<HTMLElement>('button')!;
    const { clientX, clientY } = clientCenter(close);
    expect(close.contains(document.elementFromPoint(clientX, clientY))).toBe(true);
    await userEvent.click(close);
    expect(manager.toasts.value).toEqual([]);
    await waitFor(() => expect(popup()).toBe(null));
    await wait(50);
    expect(document.querySelector('[data-testid="dialog"]')).not.toBe(null);
    expect(log).toEqual(['popover true trigger-press', 'popover false outside-press']);
  });
});

describe('anchored toasts', () => {
  test('the positioner places the toast at the anchor of `positionerProps`; a prop of the part wins; the default side is `top`; `class` and `style` of the toast are under those of the developer', async () => {
    const positioner = reactive<Props>({ class: 'mine', style: { zIndex: 2 } });
    const { exposed } = mount(ToastAnchored, { positioner });
    await nextTick();
    const manager = exposed.manager as Manager;
    manager.add({
      id: 'a',
      description: 'Copied',
      timeout: 0,
      positionerProps: {
        anchor: byId('anchor'),
        sideOffset: 8,
        class: 'theirs',
        style: { zIndex: 1, color: 'red' },
      },
    });
    const element = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('[data-testid="positioner"]');
      expect(found?.style.opacity).toBe('');
      return found!;
    });
    expect(element).toHaveAttribute('data-side', 'top');
    expect(element).toHaveAttribute('data-align', 'center');
    expect(element.className).toMatch(/^theirs mine\b/);
    expect(element.style.zIndex).toBe('2');
    expect(element.style.color).toBe('red');
    expect(element.style.getPropertyValue('--toast-index')).toBe('0');
    const anchor = byId('anchor').getBoundingClientRect();
    expect(Math.round(element.getBoundingClientRect().bottom)).toBe(Math.round(anchor.top - 8));
    expect(document.querySelector('[data-testid="arrow"]')).toHaveAttribute('data-side', 'top');
    positioner.side = 'bottom';
    await waitFor(() => expect(element).toHaveAttribute('data-side', 'bottom'));
    expect(toastRoot('a')!.style.touchAction).toBe('');
  });

  test('the arrow is hidden from a screen reader and follows the side of its positioner; a prop of the positioner wins over `positionerProps`, and a key that it does not set comes from them', async () => {
    const { exposed } = mount(ToastAnchored, { positioner: { side: 'left' } });
    await nextTick();
    const manager = exposed.manager as Manager;
    manager.add({
      id: 'a',
      description: 'Copied',
      timeout: 0,
      positionerProps: { anchor: byId('anchor'), side: 'bottom', align: 'end' },
    });
    const arrow = await waitFor(() => {
      const found = document.querySelector('[data-testid="arrow"]');
      expect(found).toHaveAttribute('data-side', 'left');
      return found!;
    });
    expect(arrow).toHaveAttribute('aria-hidden', 'true');
    const element = document.querySelector('[data-testid="positioner"]')!;
    expect(element).toHaveAttribute('data-side', 'left');
    expect(element).toHaveAttribute('data-align', 'end');
  });

  test('a positioner in its leave keeps its index, and the toast behind it gets the index 0', async () => {
    style(
      '.toast-leave-active [data-id] { transition: opacity 300ms } .toast-leave-to [data-id] { opacity: 0 }',
    );
    const { exposed } = mount(ToastAnchored, { group: { duration: 300 } });
    await nextTick();
    const manager = exposed.manager as Manager;
    for (const id of ['oldest', 'newest']) {
      manager.add({ id, description: id, timeout: 0, positionerProps: { anchor: byId('anchor') } });
    }
    await waitFor(() =>
      expect(document.querySelectorAll('[data-testid="positioner"]')).toHaveLength(2),
    );
    const [newest, oldest] = document.querySelectorAll<HTMLElement>('[data-testid="positioner"]');
    expect(newest!.style.getPropertyValue('--toast-index')).toBe('0');
    expect(oldest!.style.getPropertyValue('--toast-index')).toBe('1');
    manager.close('newest');
    await nextTick();
    expect(newest!.isConnected).toBe(true);
    expect(newest!.style.getPropertyValue('--toast-index')).toBe('0');
    expect(oldest!.style.getPropertyValue('--toast-index')).toBe('0');
  });

  test('with no anchor, the positioner renders with its default side and alignment', async () => {
    const { exposed } = mount(ToastAnchored);
    await nextTick();
    (exposed.manager as Manager).add({ id: 'a', description: 'Free', positionerProps: {} });
    const element = await waitFor(() => {
      const found = document.querySelector('[data-testid="positioner"]');
      expect(found).not.toBe(null);
      return found!;
    });
    expect(element).toHaveAttribute('data-side', 'top');
    expect(element).toHaveAttribute('data-align', 'center');
  });

  test('a positioner in a <TransitionGroup> with `duration` keeps its root while the root animates', async () => {
    style(
      '.toast-leave-active [data-id] { transition: opacity 200ms } .toast-leave-to [data-id] { opacity: 0 }',
    );
    const { exposed } = mount(ToastAnchored, { group: { duration: 200 } });
    await nextTick();
    const manager = exposed.manager as Manager;
    const onRemove = vi.fn();
    manager.add({
      id: 'a',
      description: 'A',
      timeout: 0,
      onRemove,
      positionerProps: { anchor: byId('anchor') },
    });
    await waitFor(() => expect(toastRoot('a')).not.toBe(null));
    const root = toastRoot('a')!;
    manager.close('a');
    await wait(100);
    expect(root.isConnected).toBe(true);
    await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1));
    expect(root.isConnected).toBe(false);
  });
});

describe('VUE-60: one root node', () => {
  test('the viewport renders one element, with its sentinels in it after F6', async () => {
    const { manager } = await mountToasts();
    await added(manager, { id: 'a', title: 'A' });
    byId('toast-before').focus();
    await pressF6();
    const region = viewport();
    expect(region.previousElementSibling?.getAttribute('tabindex')).not.toBe('0');
    expect(region.firstElementChild).toHaveAttribute('tabindex', '0');
    expect(region.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(region.lastElementChild).toHaveAttribute('tabindex', '0');
  });
});

// The case throws in `setup`, so it is the last of the file.
describe('a part outside its parent', () => {
  test('throws an error that names the part and its parent', () => {
    expect(String(mountError(ToastPartAlone, { part: 'Root' }))).toContain(
      '<Toast.Root> must be inside <Toast.Provider>',
    );
    expect(String(mountError(ToastPartAlone, { part: 'Title', inProvider: true }))).toContain(
      '<Toast.Title> must be inside <Toast.Root>',
    );
    expect(String(mountError(ToastPartAlone, { part: 'useToastManager' }))).toContain(
      'Toast.useToastManager() must be inside <Toast.Provider>',
    );
    for (const part of ['Viewport', 'Positioner']) {
      expect(String(mountError(ToastPartAlone, { part }))).toContain(
        `<Toast.${part}> must be inside <Toast.Provider>`,
      );
    }
    expect(String(mountError(ToastPartAlone, { part: 'Description', inProvider: true }))).toContain(
      '<Toast.Description> must be inside <Toast.Root>',
    );
    expect(String(mountError(ToastPartAlone, { part: 'Arrow', inProvider: true }))).toContain(
      '<Toast.Arrow> must be inside <Toast.Positioner>',
    );
    // After the error, Vapor renders the part with no setup, and warns about each binding.
    takeReportedMessages();
  });
});
