import { beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick } from 'vue';
import PopupLevels from '../../test/fixtures/PopupLevels.vue';
import { byTestId, existingByTestId as get, opened } from '../../test/page';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

const platform = vi.hoisted(() => ({ android: true }));

vi.mock('../common/platform', async () => {
  const actual = await vi.importActual<typeof import('../common/platform')>('../common/platform');
  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: {
        ...actual.platform.os,
        get android() {
          return platform.android;
        },
      },
    },
  };
});

/** Does what a browser does with a `CloseWatcher` (test/measurements/drawer.test.ts). */
class TestCloseWatcher extends EventTarget {
  static active: TestCloseWatcher[] = [];
  constructor() {
    super();
    TestCloseWatcher.active.push(this);
  }
  destroy() {
    TestCloseWatcher.active = TestCloseWatcher.active.filter((each) => each !== this);
  }
  /** Gives `false` when a listener prevented the `cancel` event, so the watcher stays. */
  requestClose(cancelable = true) {
    const closes = this.dispatchEvent(new Event('cancel', { cancelable }));
    if (closes && TestCloseWatcher.active.includes(this)) {
      this.destroy();
      this.dispatchEvent(new Event('close'));
    }
    return closes;
  }
}

beforeEach(() => {
  platform.android = true;
  TestCloseWatcher.active = [];
  vi.stubGlobal('CloseWatcher', TestCloseWatcher);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
});

/** The back gesture. With no watcher, the browser leaves the page. */
async function back({ cancelable = true } = {}) {
  const { active } = TestCloseWatcher;
  expect(active.length).toBeLessThanOrEqual(1);
  const result = active[0] ? active[0].requestClose(cancelable) : 'leaves the page';
  await nextTick();
  return result;
}

type Family =
  'drawer' | 'dialog' | 'alert-dialog' | 'popover' | 'tooltip' | 'menu' | 'select' | 'combobox';
interface Details {
  reason: string;
  cancel(): void;
  allowPropagation(): void;
}
interface Level {
  family: Family;
  root?: Record<string, unknown>;
  portal?: Record<string, unknown>;
  /** Runs at each `openChange`. */
  onChange?(open: boolean, details: Details): void;
}

const popup = (index: number) => () => byTestId(`popup-${index}`);
const isShown = (index: number) => popup(index)()?.checkVisibility() ?? false;

/** Waits until the popup closed. A select keeps its closed popup in the document. */
async function closed(index: number) {
  await waitFor(() => expect(isShown(index)).toBe(false));
}

/** Mounts open popups, each in the popup of the one before, and logs their changes by family. */
async function mountLevels(...levels: (Family | Level)[]) {
  const log: string[] = [];
  const given = levels.map((level) => (typeof level === 'string' ? { family: level } : level));
  mount(PopupLevels, {
    levels: given.map(({ family, root, portal, onChange }: Level) => ({
      family,
      portal,
      root: {
        defaultOpen: true,
        ...root,
        onOpenChange(open: boolean, details: Details) {
          log.push(`${family} ${open} ${details.reason}`);
          onChange?.(open, details);
        },
      },
    })),
  });
  for (const [index, level] of given.entries()) {
    if (level.root?.defaultOpen !== false) await opened(popup(index));
  }
  await nextTick();
  return log;
}

const POPUPS: Family[] = [
  'dialog',
  'alert-dialog',
  'popover',
  'tooltip',
  'menu',
  'select',
  'combobox',
];

describe('the back gesture', () => {
  test('closes the top drawer with the reason `close-watcher`, and then the drawer below', async () => {
    const log = await mountLevels('drawer', 'drawer');
    await back();
    await closed(1);
    expect(isShown(0)).toBe(true);
    await back();
    await closed(0);
    expect(log).toEqual(['drawer false close-watcher', 'drawer false close-watcher']);
    expect(await back()).toBe('leaves the page');
  });

  test.each(POPUPS)(
    'VUE-262: closes the %s above a drawer, and then the drawer',
    async (family) => {
      const log = await mountLevels('drawer', family);
      await back();
      await closed(1);
      expect(isShown(0)).toBe(true);
      expect(log).toEqual([`${family} false close-watcher`]);
      await back();
      await closed(0);
      expect(log.slice(1)).toEqual(['drawer false close-watcher']);
      expect(await back()).toBe('leaves the page');
    },
  );

  test('closes the alert dialog that a drawer opens in place of its close, and keeps the drawer', async () => {
    const log = await mountLevels(
      {
        family: 'drawer',
        onChange(_, details) {
          details.cancel();
          get('trigger-1').click();
        },
      },
      { family: 'alert-dialog', root: { defaultOpen: false } },
    );
    expect(await back()).toBe(false);
    await opened(popup(1));
    await back({ cancelable: false });
    await closed(1);
    expect(isShown(0)).toBe(true);
    expect(log).toEqual([
      'drawer false close-watcher',
      'alert-dialog true trigger-press',
      'alert-dialog false close-watcher',
    ]);
    expect(await back()).toBe(false);
    await opened(popup(1));
  });

  test('closes two dialogs above a drawer one at a time', async () => {
    const log = await mountLevels('drawer', 'dialog', 'alert-dialog');
    await back();
    await closed(2);
    expect(isShown(1)).toBe(true);
    await back();
    await closed(1);
    expect(isShown(0)).toBe(true);
    await back();
    await closed(0);
    expect(log).toEqual([
      'alert-dialog false close-watcher',
      'dialog false close-watcher',
      'drawer false close-watcher',
    ]);
  });

  test('closes a drawer above a dialog above a drawer one at a time', async () => {
    const log = await mountLevels('drawer', 'dialog', 'drawer');
    await back();
    await closed(2);
    expect(isShown(1)).toBe(true);
    await back();
    await closed(1);
    expect(isShown(0)).toBe(true);
    await back();
    await closed(0);
    expect(log).toEqual([
      'drawer false close-watcher',
      'dialog false close-watcher',
      'drawer false close-watcher',
    ]);
  });

  test('closes a submenu, then its menu, then the drawer', async () => {
    await mountLevels('drawer', 'menu', { family: 'menu', root: { defaultOpen: false } });
    get('trigger-2').focus();
    await userEvent.keyboard('{ArrowRight}');
    await opened(popup(2));
    await waitFor(() => expect(get('popup-2').contains(document.activeElement)).toBe(true));
    await back();
    await closed(2);
    expect(isShown(1)).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(get('trigger-2')));
    await back();
    await closed(1);
    expect(isShown(0)).toBe(true);
    await back();
    await closed(0);
  });

  test('with `closeParentOnEsc`, closes a submenu and its menu, and keeps the drawer', async () => {
    const log = await mountLevels('drawer', 'menu', {
      family: 'menu',
      root: { closeParentOnEsc: true },
    });
    await back();
    await closed(1);
    expect(isShown(0)).toBe(true);
    expect(log).toEqual(['menu false close-watcher', 'menu false close-watcher']);
  });

  test('closes the drawer with an empty combobox popup, which a style hides', async () => {
    const log = await mountLevels('drawer', { family: 'combobox', root: { items: [] } });
    await back();
    await closed(0);
    expect(log).toEqual(['combobox false close-watcher', 'drawer false close-watcher']);
  });

  test('closes the drawer, and not a popup above it that Escape does not close', async () => {
    const log = await mountLevels('drawer', { family: 'menu', root: { disabled: true } });
    await back();
    await closed(0);
    expect(log).toEqual(['drawer false close-watcher']);
  });

  test('closes the drawer too when a listener of the popup calls `allowPropagation()`', async () => {
    const log = await mountLevels('drawer', {
      family: 'dialog',
      onChange: (_, details) => details.allowPropagation(),
    });
    await back();
    await closed(0);
    expect(log).toEqual(['dialog false close-watcher', 'drawer false close-watcher']);
  });

  test.each<Family>(['popover', 'menu', 'select', 'combobox'])(
    'gives the focus back to the trigger of the %s, whose popup leaves with no animation',
    async (family) => {
      await mountLevels('drawer', {
        family,
        root: { defaultOpen: false },
        portal: family === 'select' ? {} : { keepMounted: true },
      });
      const trigger = get('trigger-1');
      await userEvent.click(trigger);
      await waitFor(() => expect(isShown(1)).toBe(true));
      if (family !== 'combobox') {
        await waitFor(() => expect(get('popup-1').contains(document.activeElement)).toBe(true));
      }
      await back();
      await closed(1);
      expect(get('popup-1')).toHaveAttribute('data-instant', 'dismiss');
      await waitFor(() => expect(document.activeElement).toBe(trigger));
    },
  );

  test('closes a tooltip with no animation', async () => {
    await mountLevels('drawer', { family: 'tooltip', portal: { keepMounted: true } });
    await back();
    await closed(1);
    expect(get('popup-1')).toHaveAttribute('data-instant', 'dismiss');
  });

  test.each<Family>(['drawer', ...POPUPS])(
    'keeps the %s open for a cancelled request, unless the browser does not let a page cancel',
    async (family) => {
      await mountLevels('drawer', { family, onChange: (_, details) => details.cancel() });
      expect(await back()).toBe(false);
      expect(isShown(1)).toBe(true);
      await back({ cancelable: false });
      await closed(1);
      expect(isShown(0)).toBe(true);
      await back();
      await closed(0);
    },
  );

  test('stays on the page while the parent keeps the drawer open', async () => {
    const log = await mountLevels({ family: 'drawer', root: { open: true } });
    await back();
    await back();
    expect(log).toEqual(['drawer false close-watcher', 'drawer false close-watcher']);
    expect(isShown(0)).toBe(true);
  });

  test('leaves the page with an open dialog and no open drawer', async () => {
    const log = await mountLevels('dialog', { family: 'drawer', root: { defaultOpen: false } });
    expect(await back()).toBe('leaves the page');
    expect(log).toEqual([]);
  });

  test('on another system, a drawer and a dialog above it hold no watcher', async () => {
    platform.android = false;
    await mountLevels('drawer', 'dialog');
    expect(TestCloseWatcher.active).toEqual([]);
  });

  // `requestClose()` does what the gesture does, for one watcher.
  test.runIf('CloseWatcher' in window)(
    'closes each popup and then the drawer with the `CloseWatcher` of the browser',
    async () => {
      vi.unstubAllGlobals();
      type Native = EventTarget & { requestClose(): void };
      const Watcher = (window as unknown as { CloseWatcher: new () => Native }).CloseWatcher;
      const watchers: Native[] = [];
      vi.stubGlobal(
        'CloseWatcher',
        class extends Watcher {
          constructor() {
            super();
            watchers.push(this);
          }
        },
      );
      const log = await mountLevels('drawer', 'dialog', 'select');
      for (const index of [2, 1, 0]) {
        for (const watcher of [...watchers]) watcher.requestClose();
        await closed(index);
        if (index > 0) expect(isShown(index - 1)).toBe(true);
      }
      expect(log).toEqual([
        'select false close-watcher',
        'dialog false close-watcher',
        'drawer false close-watcher',
      ]);
    },
  );
});
