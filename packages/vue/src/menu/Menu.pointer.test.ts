import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import { Menu, type MenuRootChangeEventDetails } from '@vase-ui/vue/menu';
import { fireEvent } from '../../test/fireEvent';
import MenuHandlePayloads from '../../test/fixtures/MenuHandlePayloads.vue';
import MenuItemOpensDialog from '../../test/fixtures/MenuItemOpensDialog.vue';
import MenuParts from '../../test/fixtures/MenuParts.vue';
import { isScrollLocked } from '../../test/fixtures/scrollDocument';
import { mountTree } from '../../test/menuFilter';
import { clientCenter, firePointer, holdPress, touchDrag } from '../../test/pointer';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

type Props = Record<string, unknown>;

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const popup = () => byTestId('popup');
const item = (key: string) => document.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const BLOCK = 'body > div[role="presentation"]:not([data-testid])';

async function mountMenu(setup: Props = {}) {
  const result = mount(MenuParts, setup);
  await nextTick();
  const trigger = result.root.querySelector<HTMLElement>('[data-testid="trigger"]')!;
  return { ...result, trigger };
}

function centerOf(element: Element) {
  const { clientX, clientY } = clientCenter(element);
  return { x: clientX, y: clientY };
}

describe('the hover', () => {
  test('a second move on the same item of the parent does not start the close delay of the submenu again', async () => {
    let closedAt = 0;
    let highlightedAt = 0;
    const { trigger } = await mountMenu({
      root: {
        onItemHighlighted: (element: HTMLElement | undefined) => {
          if (element?.getAttribute('data-key') === 'a') highlightedAt ||= performance.now();
        },
      },
      trigger: { openOnHover: true, delay: 0 },
      submenu: {
        root: { onOpenChange: (open: boolean) => (closedAt = open ? 0 : performance.now()) },
        trigger: { delay: 0, closeDelay: 600 },
      },
    });
    await userEvent.hover(trigger);
    await waitFor(() => expect(popup()).not.toBe(null));
    await userEvent.hover(item('sub'));
    await waitFor(() => expect(byTestId('sub-popup')).not.toBe(null));
    // The pointer leaves the submenu trigger away from the submenu, so the item takes the highlight.
    await userEvent.hover(item('a'));
    await waitFor(() => expect(highlightedAt).not.toBe(0));
    await wait(300 - (performance.now() - highlightedAt));
    expect(byTestId('sub-popup')).not.toBe(null);
    await userEvent.hover(item('a'), { position: { x: 6, y: 4 } });
    await waitFor(() => expect(byTestId('sub-popup')).toBe(null));
    // A second start of the delay would close the submenu 900 ms after the highlight.
    expect(closedAt - highlightedAt).toBeLessThan(800);
  });

  test('a hover that starts on a closed kept submenu still opens it after a sibling opens', async () => {
    const first = reactive<Props>({ open: false });
    first['onUpdate:open'] = (open: boolean) => (first.open = open);
    await mountMenu({
      root: { defaultOpen: true },
      submenu: { root: first, trigger: { openOnHover: false } },
      sibling: { trigger: { delay: 100 }, portal: { keepMounted: true } },
    });
    await waitFor(() => expect(popup()).not.toBe(null));
    expect(byTestId('sibling-popup')).toHaveAttribute('hidden');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const sibling = item('sibling');
    await firePointer.move(sibling, {
      ...clientCenter(sibling),
      pointerType: 'mouse',
      timeStamp: 1,
    });
    first.open = true;
    await waitFor(() => expect(byTestId('sub-popup')).not.toBe(null));
    vi.advanceTimersByTime(99);
    await nextTick();
    expect(byTestId('sibling-popup')).toHaveAttribute('hidden');
    vi.advanceTimersByTime(1);
    await waitFor(() => expect(byTestId('sibling-popup')).not.toHaveAttribute('hidden'));
    expect(item('sibling')).toHaveAttribute('aria-expanded', 'true');
  });

  test('VUE-208: a hover open that a controlled root does not apply reports no close when the pointer leaves', async () => {
    const log: string[] = [];
    const { trigger } = await mountMenu({
      root: {
        open: false,
        onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) =>
          log.push(`${open} ${details.reason}`),
      },
      trigger: { openOnHover: true, delay: 0 },
    });
    await userEvent.hover(trigger);
    await waitFor(() => expect(log).toEqual(['true trigger-hover']));
    expect(popup()).toBe(null);
    await userEvent.hover(document.getElementById('outside')!);
    await wait(100);
    expect(log).toEqual(['true trigger-hover']);
  });

  test('a hover open that a listener canceled reports nothing when the pointer leaves', async () => {
    const log: string[] = [];
    const { trigger } = await mountMenu({
      root: {
        onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) => {
          log.push(`${open} ${details.reason}`);
          if (details.reason === 'trigger-hover') details.cancel();
        },
      },
      trigger: { openOnHover: true, delay: 0 },
    });
    await userEvent.hover(trigger);
    await waitFor(() => expect(log).toEqual(['true trigger-hover']));
    await userEvent.hover(document.getElementById('outside')!);
    await wait(100);
    expect(log).toEqual(['true trigger-hover']);
  });

  async function secondHover() {
    const { trigger } = await mountMenu({ trigger: { openOnHover: true, delay: 100 } });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const clock = vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(1000);
    onTestFinished(() => {
      clock.mockRestore();
      vi.useRealTimers();
    });

    await userEvent.hover(trigger);
    vi.advanceTimersByTime(100);
    await waitFor(() => expect(popup()).not.toBe(null));
    clock.mockReturnValue(1900);
    await userEvent.hover(document.getElementById('outside')!);
    vi.advanceTimersByTime(0);
    await waitFor(() => expect(popup()).toBe(null));
    await nextTick();
    const mouse = { ...clientCenter(trigger), pointerType: 'mouse' };
    await fireEvent.pointerEnter(trigger, mouse);
    await firePointer.move(trigger, { ...mouse, timeStamp: 1900 });

    async function press(timeStamp: number) {
      const point = { ...mouse, timeStamp };
      await firePointer.down(trigger, { ...point, buttons: 1 });
      await firePointer.up(trigger, point);
      await fireEvent.click(trigger, { detail: 1 });
    }
    return { trigger, clock, press };
  }

  test('a press 99 ms into the second hover opens the closed menu and keeps it open', async () => {
    const { trigger, clock, press } = await secondHover();
    clock.mockReturnValue(1999);
    vi.advanceTimersByTime(99);
    await nextTick();
    expect(popup()).toBeNull();
    await press(1999);
    expect(trigger).toHaveAttribute('data-pressed');
    const menu = popup();
    expect(menu).not.toBeNull();
    vi.advanceTimersByTime(150);
    await nextTick();
    expect(trigger).toHaveAttribute('data-pressed');
    expect(popup()).toBe(menu);
  });

  test.each([499, 500])(
    'a press %i ms after a second hover open uses the time of that open',
    async (elapsed) => {
      const { trigger, clock, press } = await secondHover();
      clock.mockReturnValue(2000);
      vi.advanceTimersByTime(100);
      await waitFor(() => expect(popup()).not.toBe(null));
      await press(2000 + elapsed);
      vi.advanceTimersByTime(150);
      await nextTick();
      expect(trigger).toHaveAttribute('aria-expanded', String(elapsed < 500));
      expect(popup() !== null).toBe(elapsed < 500);
    },
  );

  test('a hover close after a move to another trigger animates: the popup leaves with no `data-instant`', async () => {
    const handle = Menu.createHandle();
    await mountTree({
      provider: false,
      input: false,
      list: false,
      transition: true,
      root: { handle },
      trigger: { handle, openOnHover: true, delay: 0, style: 'margin: 0 40px' },
      detached: { handle, openOnHover: true, delay: 0 },
      entries: [{ key: 'one' }],
    });
    const trigger = byTestId('trigger')!;
    const second = byTestId('detached')!;
    await userEvent.hover(trigger);
    await waitFor(() => expect(popup()).not.toBe(null));
    await userEvent.hover(second);
    await waitFor(() => expect(second).toHaveAttribute('aria-expanded', 'true'));
    const element = popup()!;
    await userEvent.hover(document.getElementById('outside')!);
    await waitFor(() => expect(element).toHaveClass('menu-filter-fade-leave-active'));
    await wait(100);
    expect(popup()).toBe(element);
    expect(element).not.toHaveAttribute('data-instant');
  });

  test('Enter activates the item of the pointer after the popup grows and puts a label under a pointer that rests', async () => {
    const clicks: string[] = [];
    const popupAttrs = reactive({ style: 'transform-origin: 0 0; transform: scale(0.5)' });
    const { trigger } = await mountMenu({
      group: {},
      items: [{ key: 'a', attrs: { onClick: () => clicks.push('a') } }, { key: 'b' }],
      popup: popupAttrs,
    });
    await userEvent.click(trigger);
    await waitFor(() => expect(popup()).not.toBe(null));
    await userEvent.hover(item('a'));
    await waitFor(() => expect(document.activeElement).toBe(item('a')));
    popupAttrs.style = '';
    await waitFor(() => expect(byTestId('group-label')!.matches(':hover')).toBe(true));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(popup()).toBe(null));
    expect(clicks).toEqual(['a']);
  });

  test('a submenu trigger that keeps its highlight when the pointer moves to a label also keeps it after a key closes the submenu and the pointer moves again', async () => {
    const { trigger } = await mountMenu({ group: {}, submenu: { trigger: { delay: 0 } } });
    await userEvent.click(trigger);
    await waitFor(() => expect(popup()).not.toBe(null));
    await userEvent.hover(item('sub'));
    await waitFor(() => expect(byTestId('sub-popup')).not.toBe(null));
    await userEvent.hover(byTestId('group-label')!);
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(byTestId('sub-popup')).toBe(null));
    await userEvent.hover(byTestId('group-label')!, { position: { x: 4, y: 4 } });
    expect(document.activeElement).toBe(item('sub'));
  });
});

describe('the press', () => {
  test.skipIf(server.browser !== 'chromium')(
    'a touch open of a kept popup that covers the width of the view locks the scroll',
    async () => {
      const { trigger } = await mountMenu({
        portal: { keepMounted: true },
        popup: { style: { width: '100vw' } },
      });
      await touchDrag(centerOf(trigger), centerOf(trigger), 0);
      await waitFor(() => expect(document.querySelector(BLOCK)).not.toBe(null));
      await waitFor(() => expect(isScrollLocked()).toBe(true));
    },
  );

  test('a release on an item after a press on the trigger opens a dialog that stays open', async () => {
    const { exposed } = mount(MenuItemOpensDialog, { portal: { keepMounted: true } });
    await nextTick();
    const { release } = await holdPress(byTestId('trigger')!);
    await waitFor(() => expect(popup()).not.toBe(null));
    await wait(200);
    await release(centerOf(item('open')));
    await waitFor(() => expect(byTestId('dialog-popup')).not.toBe(null));
    await wait(100);
    expect(byTestId('dialog-popup')).not.toBe(null);
    expect(exposed.changes).toEqual([]);
  });

  test('a press on a second trigger while the closed popup leaves gives the open to that trigger', async () => {
    const handle = Menu.createHandle();
    const root = reactive<Props>({ handle, open: false });
    let deferred: boolean | undefined;
    let defer = false;
    root.onOpenChange = (open: boolean) => {
      if (defer) deferred = open;
      else root.open = open;
    };
    const { trigger } = await mountMenu({
      root,
      trigger: { handle },
      detached: { handle },
      portal: { keepMounted: true },
    });
    await userEvent.click(trigger);
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
    root.open = false;
    await nextTick();
    defer = true;
    const second = byTestId('detached')!;
    await userEvent.click(second);
    await waitFor(() => expect(deferred).toBe(true));
    root.open = true;
    await nextTick();
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('the focus ring', () => {
  const ringed = (element: Element) => element.matches(':focus-visible');
  const active = () => document.activeElement;

  async function tabToTrigger(trigger: HTMLElement) {
    document.getElementById('before')!.focus();
    await userEvent.keyboard('{Tab}');
    expect(active()).toBe(trigger);
  }

  test('a press on the trigger after Tab opens the menu with no ring on the popup or on an item under the pointer; an arrow key gives the ring, and a press on the trigger that closes the menu gives the trigger none', async () => {
    const { trigger } = await mountMenu();
    await tabToTrigger(trigger);
    await userEvent.pointer({ coords: centerOf(trigger), keys: '[MouseLeft]' });
    await waitFor(() => expect(active()).toBe(popup()));
    expect(ringed(popup()!)).toBe(false);
    for (const key of ['a', 'b']) {
      await userEvent.pointer({ coords: centerOf(item(key)) });
      await waitFor(() => expect(active()).toBe(item(key)));
      expect(ringed(item(key))).toBe(false);
    }
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(active()).toBe(item('c')));
    expect(ringed(item('c'))).toBe(true);
    await userEvent.pointer({ coords: centerOf(trigger), keys: '[MouseLeft]' });
    await waitFor(() => expect(popup()).toBe(null));
    await waitFor(() => expect(active()).toBe(trigger));
    expect(ringed(trigger)).toBe(false);
  });

  test('an open with ArrowDown after a press that opened and closed the menu gives the first item the ring', async () => {
    const { trigger } = await mountMenu();
    await userEvent.pointer({ coords: centerOf(trigger), keys: '[MouseLeft]' });
    await waitFor(() => expect(active()).toBe(popup()));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup()).toBe(null));
    await waitFor(() => expect(active()).toBe(trigger));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(active()).toBe(item('a')));
    expect(ringed(item('a'))).toBe(true);
  });

  test.skipIf(server.browser !== 'chromium')('a touch open gives the popup no ring', async () => {
    const { trigger } = await mountMenu();
    await tabToTrigger(trigger);
    await touchDrag(centerOf(trigger), centerOf(trigger), 0);
    await waitFor(() => expect(active()).toBe(popup()));
    expect(ringed(popup()!)).toBe(false);
  });

  test('a release on a checkbox item and on a disabled item gives it the focus with no ring', async () => {
    const { trigger } = await mountMenu({
      root: { highlightItemOnHover: false },
      items: [{ key: 'a' }, { key: 'b', attrs: { disabled: true } }],
      checkbox: {},
    });
    for (const key of ['checkbox', 'b']) {
      await tabToTrigger(trigger);
      await userEvent.pointer([{ coords: centerOf(trigger) }, '[MouseLeft>]']);
      await waitFor(() => expect(byTestId('positioner')?.style.opacity).toBe(''));
      await wait(220);
      await userEvent.pointer([{ coords: centerOf(item(key)) }, '[/MouseLeft]']);
      await waitFor(() => expect(active()).toBe(item(key)));
      expect(ringed(item(key))).toBe(false);
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(popup()).toBe(null));
    }
  });
});

describe('a handle with payloads', () => {
  test('each trigger, an outside button through the props and an outside button through the handle open the menu with the payload of the trigger', async () => {
    mount(MenuHandlePayloads);
    await nextTick();
    const button = (name: string) =>
      [...document.querySelectorAll('button')].find((each) => each.textContent?.trim() === name)!;
    const openWith = async (text: string) => {
      await waitFor(() => expect(popup()).not.toBe(null));
      await waitFor(() => expect(item('item')).toHaveTextContent(text));
    };
    const closedMenu = () => waitFor(() => expect(popup()).toBe(null));
    for (const name of ['Library', 'Playback', 'Sharing']) {
      await userEvent.click(button(name));
      await openWith(name);
      expect(button(name)).toHaveAttribute('aria-expanded', 'true');
      await userEvent.click(item('item'));
      await closedMenu();
    }
    await userEvent.click(button('Library'));
    await openWith('Library');
    await userEvent.click(button('Sharing'));
    await openWith('Sharing');
    await userEvent.click(button('Sharing'));
    await closedMenu();
    await userEvent.click(byTestId('external')!);
    await openWith('Playback');
    await userEvent.keyboard('{Escape}');
    await closedMenu();
    await userEvent.click(byTestId('via-handle')!);
    await openWith('Playback');
    await userEvent.click(item('item'));
    await closedMenu();
  });
});
