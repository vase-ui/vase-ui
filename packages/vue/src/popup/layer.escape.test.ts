import { describe, expect, onTestFinished, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import PopupLevels from '../../test/fixtures/PopupLevels.vue';
import { byTestId, existingByTestId as get, opened } from '../../test/page';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

interface Details {
  reason: string;
  cancel(): void;
  allowPropagation(): void;
}
interface Level {
  family: string;
  root?: Record<string, unknown>;
  /** The page holds `open`, as with `v-model:open`. */
  held?: boolean;
  portal?: Record<string, unknown>;
  /** Runs at each `openChange`. */
  onChange?(open: boolean, details: Details): void;
}

const isShown = (index: number) => byTestId(`popup-${index}`)?.checkVisibility() ?? false;
const allow = (_: boolean, details: Details) => details.allowPropagation();

/** Mounts open popups, each in the popup of the one before. `log` has their changes by index. */
async function mountLevels(...levels: Level[]) {
  const log: string[] = [];
  const roots = levels.map(({ root, held, onChange }, index) => {
    const props = reactive<Record<string, unknown>>({
      defaultOpen: true,
      ...root,
      onOpenChange(open: boolean, details: Details) {
        log.push(`${index} ${open} ${details.reason}`);
        onChange?.(open, details);
      },
    });
    if (held) {
      props.open = props.defaultOpen;
      props['onUpdate:open'] = (open: boolean) => (props.open = open);
    }
    return props;
  });
  mount(PopupLevels, {
    levels: levels.map(({ family, portal }, index) => ({ family, portal, root: roots[index] })),
  });
  for (const [index, { root }] of levels.entries()) {
    if (root?.defaultOpen !== false) await opened(() => byTestId(`popup-${index}`));
  }
  await nextTick();
  return { log, roots };
}

/** The popups that are open after the updates of a key press. */
async function openAfterUpdates(count: number) {
  await new Promise((resolve) => setTimeout(resolve, 50));
  return Array.from({ length: count }, (_, index) => index).filter(isShown);
}

/** Opens the menus from the one at `first` with the keyboard, so that the last one has the focus. */
async function openMenus(first: number, last: number) {
  const trigger = get(`trigger-${first}`);
  if (trigger.hasAttribute('aria-haspopup')) {
    trigger.focus();
    await userEvent.keyboard('{Enter}');
  } else {
    await userEvent.click(trigger, { button: 'right' });
  }
  for (let index = first; index <= last; index += 1) {
    if (index > first) {
      get(`trigger-${index}`).focus();
      await userEvent.keyboard('{ArrowRight}');
    }
    await waitFor(() =>
      expect(byTestId(`popup-${index}`)?.contains(document.activeElement)).toBe(true),
    );
  }
}

/** Names each target whose listener gets an Escape, one time for each press. */
function escapesOf(targets: Record<string, EventTarget>) {
  const escapes: string[] = [];
  for (const [name, target] of Object.entries(targets)) {
    const listener = () => escapes.push(name);
    target.addEventListener('keydown', listener);
    onTestFinished(() => target.removeEventListener('keydown', listener));
  }
  return escapes;
}

/** An element of the page for a portal. */
function addHost() {
  const host = document.createElement('div');
  document.body.append(host);
  onTestFinished(() => host.remove());
  return host;
}

describe('a menu with submenus', () => {
  const closed = { defaultOpen: false };
  const submenu: Level = { family: 'menu', root: { ...closed, closeParentOnEsc: true } };

  test.each(['menu', 'context-menu', 'menubar'])(
    'with `closeParentOnEsc`, Escape closes the %s and its three levels of submenus, and keeps the drawer around',
    async (family) => {
      const { log } = await mountLevels(
        { family: 'drawer' },
        { family, root: closed },
        submenu,
        submenu,
        submenu,
      );
      await openMenus(1, 4);
      log.length = 0;
      await userEvent.keyboard('{Escape}');
      expect(await openAfterUpdates(5)).toEqual([0]);
      expect(log).toEqual([
        '4 false escape-key',
        '3 false escape-key',
        '2 false escape-key',
        '1 false escape-key',
      ]);
      expect(get('popup-0').contains(document.activeElement)).toBe(true);
    },
  );

  test('with `closeParentOnEsc`, Escape closes each menu also when the focus is outside the popups', async () => {
    await mountLevels({ family: 'menu', root: closed }, submenu, submenu);
    await openMenus(0, 2);
    (document.activeElement as HTMLElement).blur();
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(3)).toEqual([]);
  });

  test('Escape closes no parent of a submenu that has no `closeParentOnEsc`', async () => {
    await mountLevels({ family: 'menu', root: closed }, { family: 'menu', root: closed }, submenu);
    await openMenus(0, 2);
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(3)).toEqual([0]);
  });

  test('with `closeParentOnEsc`, Escape keeps a submenu that calls `cancel()`, and the menus around it', async () => {
    const { log } = await mountLevels(
      { family: 'menu', root: closed },
      { ...submenu, onChange: (open, details) => !open && details.cancel() },
      submenu,
    );
    await openMenus(0, 2);
    log.length = 0;
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(3)).toEqual([0, 1]);
    expect(log).toEqual(['2 false escape-key', '1 false escape-key']);
  });

  test.each([
    { name: 'Escape', key: '{Escape}', reason: 'escape-key', order: [2, 1, 0] },
    { name: 'a press of an item', key: '{Enter}', reason: 'item-press', order: [0, 1, 2] },
  ])(
    '$name gives one change to each menu when the page holds `open` of the submenus',
    async ({ key, reason, order }) => {
      const held = { ...submenu, held: true };
      const { log } = await mountLevels({ family: 'menu', root: closed }, held, held);
      await openMenus(0, 2);
      log.length = 0;
      await userEvent.keyboard(key);
      expect(await openAfterUpdates(3)).toEqual([]);
      expect(log).toEqual(order.map((index) => `${index} false ${reason}`));
      expect(document.activeElement).toBe(get('trigger-0'));
    },
  );

  test('a menu that the page closes closes its submenu, whose page did not apply an Escape', async () => {
    const { log, roots } = await mountLevels(
      { family: 'menu', root: closed, held: true },
      { family: 'menu', root: closed, held: true },
    );
    await openMenus(0, 1);
    const apply = roots[1]!['onUpdate:open'];
    roots[1]!['onUpdate:open'] = () => {};
    await nextTick();
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(2)).toEqual([0, 1]);
    roots[1]!['onUpdate:open'] = apply;
    await nextTick();
    log.length = 0;
    roots[0]!.open = false;
    expect(await openAfterUpdates(2)).toEqual([]);
    expect(log).toEqual(['1 false sibling-open']);
  });

  test('a menu that the page closes closes its submenu, after an Escape closed both and the page opened both again', async () => {
    const portal = { keepMounted: true };
    const { log, roots } = await mountLevels(
      { family: 'menu', root: closed, held: true, portal },
      { ...submenu, held: true, portal },
    );
    await openMenus(0, 1);
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(2)).toEqual([]);
    for (const index of [0, 1]) {
      roots[index]!.open = true;
      await waitFor(() => expect(isShown(index)).toBe(true));
    }
    log.length = 0;
    roots[0]!.open = false;
    expect(await openAfterUpdates(2)).toEqual([]);
    expect(log).toEqual(['1 false sibling-open']);
  });
});

describe('Escape with `allowPropagation()`', () => {
  // The example of the handbook.
  const allowEscape = (_: boolean, details: Details) => {
    if (details.reason === 'escape-key') details.allowPropagation();
  };

  test.each([
    { family: 'popover', focus: 'popup-1' },
    { family: 'tooltip', focus: 'trigger-1' },
  ])(
    'closes a $family and the dialog below, and the elements around and the document get the key',
    async ({ family, focus }) => {
      const host = addHost();
      const escapes = escapesOf({ host, document });
      const portal = { to: host };
      const { log } = await mountLevels(
        { family: 'dialog', portal },
        { family, portal, onChange: allowEscape },
      );
      get(focus).focus();
      log.length = 0;
      await userEvent.keyboard('{Escape}');
      expect(await openAfterUpdates(2)).toEqual([]);
      expect(log).toEqual(['1 false escape-key', '0 false escape-key']);
      expect(escapes).toEqual(['host', 'document']);
    },
  );

  test('keeps the key from the elements around a popup that does not allow it', async () => {
    const host = addHost();
    const escapes = escapesOf({ host, document });
    await mountLevels(
      { family: 'popover', portal: { to: host } },
      { family: 'popover', portal: { disabled: true }, onChange: allow },
    );
    get('popup-1').focus();
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(2)).toEqual([]);
    expect(escapes).toEqual([]);
  });

  test('closes the popover below one that the page closes at the key press', async () => {
    const { log, roots } = await mountLevels(
      { family: 'popover' },
      { family: 'popover', held: true },
      {
        family: 'popover',
        onChange(_, details) {
          details.allowPropagation();
          roots[1]!.open = false;
        },
      },
    );
    get('popup-2').focus();
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(3)).toEqual([]);
    expect(log).toEqual(['2 false escape-key', '0 false escape-key']);
  });

  test('closes each popover down to the one that does not allow it, and the window does not get the key', async () => {
    const escapes = escapesOf({ window });
    await mountLevels(
      { family: 'popover' },
      { family: 'popover' },
      { family: 'popover', onChange: allow },
      { family: 'popover', onChange: allow },
    );
    get('popup-3').focus();
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(4)).toEqual([0]);
    expect(escapes).toEqual([]);
  });

  test('gives one change to each popover, and the window gets the key when each one allows it', async () => {
    const escapes = escapesOf({ window });
    const kept = { family: 'popover', root: { open: true }, onChange: allow };
    const { log } = await mountLevels(kept, kept, kept);
    get('popup-2').focus();
    await userEvent.keyboard('{Escape}');
    expect(log).toEqual(['2 false escape-key', '1 false escape-key', '0 false escape-key']);
    expect(escapes).toEqual(['window']);
  });

  test('keeps a popover that opens during the key press', async () => {
    const { log } = await mountLevels(
      {
        family: 'popover',
        onChange(_, details) {
          details.cancel();
          details.allowPropagation();
          get('trigger-1').click();
        },
      },
      { family: 'popover', root: { defaultOpen: false } },
    );
    get('popup-0').focus();
    await userEvent.keyboard('{Escape}');
    expect(await openAfterUpdates(2)).toEqual([0, 1]);
    expect(log).toEqual(['0 false escape-key', '1 true trigger-press']);
  });
});

test('Escape in a combobox with an empty popup, which a style hides, closes the popover around it and not the next one', async () => {
  const { log } = await mountLevels(
    { family: 'popover' },
    { family: 'popover' },
    { family: 'combobox', root: { items: [] } },
  );
  get('trigger-2').focus();
  await userEvent.keyboard('{Escape}');
  expect(await openAfterUpdates(2)).toEqual([0]);
  expect(log).toEqual(['2 false escape-key', '1 false escape-key']);
});
