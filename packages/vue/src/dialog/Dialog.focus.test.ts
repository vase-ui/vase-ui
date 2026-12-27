import { describe, expect, onTestFinished, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive, watch } from 'vue';
import DialogFieldFocusedAtMount from '../../test/fixtures/DialogFieldFocusedAtMount.vue';
import DialogFocusTargets from '../../test/fixtures/DialogFocusTargets.vue';
import DialogFromItem from '../../test/fixtures/DialogFromItem.vue';
import DialogOpensDialog from '../../test/fixtures/DialogOpensDialog.vue';
import DialogParts from '../../test/fixtures/DialogParts.vue';
import DialogRemovedChild from '../../test/fixtures/DialogRemovedChild.vue';
import DialogShownOpen from '../../test/fixtures/DialogShownOpen.vue';
import DialogTabStopAfterMount from '../../test/fixtures/DialogTabStopAfterMount.vue';
import PopupFocusReturn from '../../test/fixtures/PopupFocusReturn.vue';
import { mount } from '../../test/render';
import { waitSingleFrame } from '../../test/wait';
import { waitFor } from '../../test/waitFor';
import { byTestId, existingByTestId as get, opened, closed } from '../../test/page';

type Props = Record<string, unknown>;

const popupElement = () => byTestId('popup');

/** Mounts `DialogFocusTargets` with the reactive props of its popup. */
async function mountTargets(
  modal: boolean | 'trap-focus',
  popup: Props = {},
  portal: Props = {},
  drawer = false,
) {
  const popupProps = reactive<Props>(popup);
  mount(DialogFocusTargets, { modal, popup: popupProps, portal, drawer });
  await nextTick();
  return { trigger: get('trigger'), popupProps };
}

/** Opens with a press of a touch: its `click` has the pointer type of its `pointerdown`. */
function tapOpen(trigger: HTMLElement) {
  trigger.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true }),
  );
  trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

describe.each([
  { name: 'a modal dialog', modal: true },
  { name: "a `'trap-focus'` dialog", modal: 'trap-focus' },
  { name: 'a dialog that is not modal', modal: false },
] as const)('the focus props of $name', ({ modal }) => {
  // A modal dialog makes its trigger inert, and the focus of the trigger then goes to <body>.
  const triggerInUse = modal !== true;

  test('`initialFocus` goes to the first tab stop by default', async () => {
    const { trigger } = await mountTargets(modal);
    await userEvent.click(trigger);
    await opened(popupElement);
    await waitFor(() => expect(get('inside-1')).toHaveFocus());
  });

  test('`initialFocus` goes to an element', async () => {
    // The kept popup has its elements before the open, as a template ref has them after the mount.
    const { trigger, popupProps } = await mountTargets(modal, {}, { keepMounted: true });
    popupProps.initialFocus = get('inside-2');
    await userEvent.click(trigger);
    await waitFor(() => expect(get('inside-2')).toHaveFocus());
  });

  test.each([
    { returns: 'an element', value: () => get('inside-2'), focused: 'inside-2' },
    { returns: 'true', value: () => true, focused: 'inside-1' },
    { returns: 'null', value: () => null, focused: 'inside-1' },
  ])(
    '`initialFocus` follows a function that returns $returns, and is called one time',
    async ({ value, focused }) => {
      const calls: string[] = [];
      const { trigger } = await mountTargets(modal, {
        initialFocus: (type: string) => {
          calls.push(type);
          return value();
        },
      });
      await userEvent.click(trigger);
      await opened(popupElement);
      await waitFor(() => expect(get(focused)).toHaveFocus());
      await userEvent.click(get('close'));
      await closed(popupElement);
      await waitFor(() => expect(trigger).toHaveFocus());
      expect(calls).toEqual(['mouse']);
    },
  );

  test.runIf(triggerInUse)('`initialFocus` false moves no focus', async () => {
    const { trigger } = await mountTargets(modal, { initialFocus: false });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await opened(popupElement);
    await waitSingleFrame();
    expect(trigger).toHaveFocus();
  });

  test.runIf(triggerInUse)(
    '`initialFocus` gets the type of the open, and a function that returns nothing moves no focus',
    async () => {
      const calls: string[] = [];
      const { trigger } = await mountTargets(modal, {
        initialFocus: (type: string) => {
          calls.push(type);
          return type === 'keyboard' ? get('inside-2') : undefined;
        },
      });
      await userEvent.click(trigger);
      const popup = await opened(popupElement);
      await waitSingleFrame();
      // WebKit on macOS gives a button no focus at a press, so the case reads that the popup has none.
      expect(popup.contains(document.activeElement)).toBe(false);
      await userEvent.keyboard('{Escape}');
      await closed(popupElement);
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(get('inside-2')).toHaveFocus());
      await userEvent.keyboard('{Escape}');
      await closed(popupElement);
      tapOpen(trigger);
      await opened(popupElement);
      expect(calls).toEqual(['mouse', 'keyboard', 'touch']);
    },
  );

  test('`finalFocus` goes to the trigger by default, and to an element', async () => {
    const { trigger, popupProps } = await mountTargets(modal);
    await userEvent.click(trigger);
    await opened(popupElement);
    await userEvent.click(get('close'));
    await closed(popupElement);
    await waitFor(() => expect(trigger).toHaveFocus());
    popupProps.finalFocus = get('outside-target');
    await userEvent.click(trigger);
    await opened(popupElement);
    await userEvent.click(get('close'));
    await closed(popupElement);
    await waitFor(() => expect(get('outside-target')).toHaveFocus());
  });

  test.each([
    { returns: 'an element', value: () => get('outside-target'), focused: 'outside-target' },
    { returns: 'true', value: () => true, focused: 'trigger' },
    { returns: 'null', value: () => null, focused: 'trigger' },
  ])(
    '`finalFocus` follows a function that returns $returns, and is called one time',
    async ({ value, focused }) => {
      const calls: string[] = [];
      const { trigger } = await mountTargets(modal, {
        finalFocus: (type: string) => {
          calls.push(type);
          return value();
        },
      });
      await userEvent.click(trigger);
      await opened(popupElement);
      await userEvent.click(get('close'));
      await closed(popupElement);
      await waitFor(() => expect(get(focused)).toHaveFocus());
      expect(calls).toHaveLength(1);
    },
  );

  test('`finalFocus` false moves no focus, so the focus of the removed close button goes to <body>', async () => {
    const { trigger } = await mountTargets(modal, { finalFocus: false });
    await userEvent.click(trigger);
    await opened(popupElement);
    await userEvent.click(get('close'));
    await closed(popupElement);
    await waitSingleFrame();
    expect(trigger).not.toHaveFocus();
    expect(document.activeElement).toBe(document.body);
  });

  test('`finalFocus` gets the type of the close', async () => {
    const calls: string[] = [];
    const { trigger } = await mountTargets(modal, {
      finalFocus: (type: string) => {
        calls.push(type);
        return type === 'keyboard' ? get('outside-target') : true;
      },
    });
    await userEvent.click(trigger);
    await opened(popupElement);
    await userEvent.click(get('close'));
    await closed(popupElement);
    await waitFor(() => expect(trigger).toHaveFocus());
    await userEvent.click(trigger);
    await opened(popupElement);
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
    await waitFor(() => expect(get('outside-target')).toHaveFocus());
    expect(calls).toEqual(['mouse', 'keyboard']);
  });

  test('a `finalFocus` function runs while the template refs of the popup are set', async () => {
    const { exposed } = mount(DialogParts, {
      root: { modal, defaultOpen: true },
      popup: { finalFocus: () => (exposed.popup ? document.getElementById('after') : false) },
    });
    await opened(popupElement);
    await waitFor(() => expect(byTestId('field')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
    await waitFor(() => expect(document.getElementById('after')).toHaveFocus());
  });

  test('a close by the parent after a close by a key gives `finalFocus` no type', async () => {
    const calls: string[] = [];
    const root = reactive<Props>({ modal, open: true });
    root['onUpdate:open'] = (open: boolean) => (root.open = open);
    mount(DialogParts, { root, popup: { finalFocus: (type: string) => void calls.push(type) } });
    await opened(popupElement);
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
    root.open = true;
    await opened(popupElement);
    await waitSingleFrame();
    root.open = false;
    await closed(popupElement);
    await waitFor(() => expect(calls).toEqual(['keyboard', '']));
  });

  // A dialog that is not modal closes when the focus leaves it.
  test.runIf(modal === true)(
    'after an `initialFocus` outside the popup, the close gives the focus to `finalFocus`, else to the trigger',
    async () => {
      const { trigger, popupProps } = await mountTargets(modal, {
        initialFocus: () => get('outside-before'),
      });
      for (const [finalFocus, focused] of [
        [undefined, 'trigger'],
        [() => get('outside-target'), 'outside-target'],
      ] as const) {
        popupProps.finalFocus = finalFocus;
        await userEvent.click(trigger);
        await opened(popupElement);
        await waitSingleFrame();
        await userEvent.click(get('close'));
        await closed(popupElement);
        await waitFor(() => expect(get(focused)).toHaveFocus());
      }
    },
  );
});

describe.each([
  { family: 'dialog', drawer: false },
  { family: 'drawer', drawer: true },
])('VUE-230: a modal $family', ({ drawer }) => {
  test.each([
    { name: '`initialFocus` false', initialFocus: () => false },
    {
      name: 'an `initialFocus` element outside the popup',
      initialFocus: () => get('outside-target'),
    },
  ])(
    'with $name gives the focus to <body> and none to an outside element; Tab goes to the first tab stop of the popup, and the close gives the focus to the trigger',
    async ({ initialFocus }) => {
      const { trigger, popupProps } = await mountTargets(true, {}, {}, drawer);
      const outside = get('outside-target') as HTMLInputElement;
      let focuses = 0;
      outside.addEventListener('focus', () => (focuses += 1));
      popupProps.initialFocus = initialFocus();
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      await opened(popupElement);
      await waitSingleFrame();
      expect(trigger.closest('[inert]')).not.toBe(null);
      expect(document.activeElement).toBe(document.body);
      await userEvent.keyboard('ab');
      expect(outside.value).toBe('');
      expect(focuses).toBe(0);
      await userEvent.keyboard('{Tab}');
      await waitFor(() => expect(get('inside-1')).toHaveFocus());
      await userEvent.keyboard('{Escape}');
      await closed(popupElement);
      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );

  test('with `initialFocus` false takes the focus from a text field outside, so typed text does not reach it', async () => {
    const { trigger } = await mountTargets(true, { initialFocus: false }, {}, drawer);
    const outside = get('outside-target') as HTMLInputElement;
    outside.focus();
    trigger.click();
    await opened(popupElement);
    await waitSingleFrame();
    expect(document.activeElement).toBe(document.body);
    await userEvent.keyboard('ab');
    expect(outside.value).toBe('');
  });
});

describe('the focus of a dialog', () => {
  test('a touch open focuses the popup and not its first field', async () => {
    const trigger = (await mountTargets(false)).trigger;
    tapOpen(trigger);
    const popup = await opened(popupElement);
    await waitFor(() => expect(popup).toHaveFocus());
    expect(get('inside-1')).not.toHaveFocus();
  });

  test('goes to a box that takes a tab stop in the update after its mount', async () => {
    mount(DialogTabStopAfterMount);
    await waitFor(() => expect(get('box')).toHaveFocus());
  });

  test('moves no focus when the dialog closes in the update of its open', async () => {
    const { exposed } = mount(DialogParts, {
      root: { modal: false },
      popup: { initialFocus: () => document.getElementById('outside') },
    });
    await nextTick();
    const trigger = document.querySelector<HTMLElement>('[data-key="t"]')!;
    trigger.focus();
    trigger.click();
    // This callback runs after the update of the open, and before the first focus.
    void nextTick(() => exposed.root.close());
    await closed(popupElement);
    await waitSingleFrame();
    expect(trigger).toHaveFocus();
  });

  test('uses the new element of a template ref bound to `finalFocus` when the close replaces it', async () => {
    mount(PopupFocusReturn, { family: 'dialog', give: 'element' });
    await nextTick();
    await userEvent.click(get('opener'));
    await waitFor(() => expect(byTestId('decide')).toHaveFocus());
    await userEvent.click(get('decide'));
    await closed(popupElement);
    expect(get('target')).toHaveTextContent('Target 1');
    expect(get('target')).toHaveFocus();
  });

  test('Escape uses the `finalFocus` element that the `open-change` listener sets', async () => {
    const popup = reactive<Props>({});
    mount(DialogParts, {
      root: {
        defaultOpen: true,
        onOpenChange(open: boolean) {
          if (!open) popup.finalFocus = document.getElementById('after');
        },
      },
      popup,
    });
    await waitFor(() => expect(byTestId('field')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
    expect(document.getElementById('after')).toHaveFocus();
  });

  test('keeps the new `finalFocus` when a watcher removes the popup after the close update', async () => {
    const root = reactive({ open: true });
    const popup = reactive<Props>({});
    const scene = reactive({ popup: true });
    mount(DialogParts, { root, popup, scene });
    await waitFor(() => expect(byTestId('field')).toHaveFocus());
    watch(
      () => root.open,
      () => (scene.popup = false),
      { flush: 'post', once: true },
    );
    root.open = false;
    popup.finalFocus = document.getElementById('after');
    await closed(popupElement);
    expect(document.getElementById('after')).toHaveFocus();
  });

  test('a kept popup moves no focus when the parent sets `finalFocus` and `open` to false together', async () => {
    const root = reactive({ open: true });
    const popup = reactive<Props>({ finalFocus: () => document.getElementById('after') });
    mount(DialogParts, { root, popup, portal: { keepMounted: true } });
    await waitFor(() => expect(byTestId('field')).toHaveFocus());
    root.open = false;
    popup.finalFocus = false;
    await waitFor(() => expect(get('popup')).toHaveAttribute('hidden'));
    await waitSingleFrame();
    expect(document.activeElement).toBe(document.body);
  });

  test('leaves the focus on an element that code focuses after the close', async () => {
    mount(DialogParts, {
      root: { modal: false },
      close: {
        'data-testid': 'close',
        onClick: () =>
          void Promise.resolve().then(() => document.getElementById('outside')!.focus()),
      },
    });
    await nextTick();
    await userEvent.click(document.querySelector<HTMLElement>('[data-key="t"]')!);
    await opened(popupElement);
    await userEvent.click(get('close'));
    await closed(popupElement);
    await waitSingleFrame();
    expect(document.activeElement).toBe(document.getElementById('outside'));
  });

  test.each(['Close', 'Escape'])(
    'a modal dialog that closes and opens another modal dialog in one task: the close of the second by %s gives the focus to the trigger of the first',
    async (close) => {
      mount(DialogOpensDialog);
      await nextTick();
      await userEvent.click(get('first-trigger'));
      await waitFor(() => expect(byTestId('next')).toHaveFocus());
      await userEvent.click(get('next'));
      await waitFor(() => expect(byTestId('close')).toHaveFocus());
      if (close === 'Close') await userEvent.click(get('close'));
      else await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(byTestId('second-popup')).toBe(null));
      await waitSingleFrame();
      expect(get('first-trigger')).toHaveFocus();
    },
  );

  test('a modal dialog that unmounts at its close gives the focus back to its opener', async () => {
    mount(DialogOpensDialog, { mode: 'unmount-on-close' });
    await nextTick();
    // A click gives a button no focus in WebKit on macOS.
    get('opener').focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(byTestId('close')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(byTestId('second-popup')).toBe(null));
    await waitSingleFrame();
    expect(get('opener')).toHaveFocus();
  });

  test.each([
    { name: 'a dialog', mode: 'mount-from-dialog' },
    { name: 'a popover', mode: 'mount-from-popover' },
  ] as const)(
    '$name that closes and mounts a modal dialog in one task: the close of the dialog gives the focus to the trigger of the first',
    async ({ mode }) => {
      mount(DialogOpensDialog, { mode });
      await nextTick();
      await userEvent.click(get('first-trigger'));
      await waitFor(() => expect(byTestId('next')).toHaveFocus());
      await userEvent.click(get('next'));
      await waitFor(() => expect(byTestId('close')).toHaveFocus());
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(byTestId('second-popup')).toBe(null));
      await waitSingleFrame();
      expect(get('first-trigger')).toHaveFocus();
    },
  );

  test('an in-place popover in a modal dialog that opens another modal dialog gives the focus back to the trigger of the popover', async () => {
    mount(DialogOpensDialog, { mode: 'in-place-popover' });
    await nextTick();
    await userEvent.click(get('first-trigger'));
    await waitFor(() => expect(byTestId('popover-trigger')).toHaveFocus());
    await userEvent.click(get('popover-trigger'));
    await waitFor(() => expect(byTestId('next')).toHaveFocus());
    await userEvent.click(get('next'));
    await waitFor(() => expect(byTestId('close')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(byTestId('second-popup')).toBe(null));
    await waitSingleFrame();
    expect(get('popover-trigger')).toHaveFocus();
  });

  test('a trigger that is disabled while its popup is open and enabled by the close gets the focus', async () => {
    const attrs = reactive({ disabled: false });
    mount(DialogParts, {
      triggers: [{ key: 't', attrs }],
      root: { onOpenChange: (open: boolean) => (attrs.disabled = open) },
    });
    await nextTick();
    const trigger = document.querySelector<HTMLElement>('[data-key="t"]')!;
    await userEvent.click(trigger);
    await opened(popupElement);
    await waitFor(() => expect(trigger).toBeDisabled());
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  test('goes to the popup when a field that took the focus at its own mount leaves', async () => {
    const scene = reactive({ field: true });
    mount(DialogFieldFocusedAtMount, { scene });
    await waitFor(() => expect(get('field')).toHaveFocus());
    await waitSingleFrame();
    scene.field = false;
    await waitFor(() => expect(get('popup')).toHaveFocus());
  });

  test('goes to the popup when the focused button unmounts at its `pointerdown`, and an outside press still closes', async () => {
    mount(DialogRemovedChild);
    await opened(popupElement);
    await waitFor(() => expect(get('remove')).toHaveFocus());
    get('remove').dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }),
    );
    await waitFor(() => expect(get('popup')).toHaveFocus());
    await userEvent.pointer({ coords: { x: 5, y: 5 }, keys: '[MouseLeft]' });
    await closed(popupElement);
  });

  test.each([
    { name: 'the select', source: 'select' },
    { name: 'the select, with a kept dialog', source: 'select', keepMountedDialog: true },
    { name: 'the kept menu', source: 'menu', keepMountedMenu: true },
    {
      name: 'the menu, whose item is a trigger with a handle',
      source: 'menu',
      detachedTrigger: true,
    },
    {
      name: 'the kept menu, which the press did not focus',
      source: 'menu',
      keepMountedMenu: true,
      pressKeepsFocus: true,
    },
  ] as const)(
    'goes back to the trigger of $name whose item opened the dialog',
    async ({ name: _, ...props }) => {
      mount(DialogFromItem, props);
      await nextTick();
      await userEvent.click(get('source-trigger'));
      const item = await waitFor(() => {
        const found = [
          ...document.querySelectorAll<HTMLElement>('[role="option"], [role="menuitem"]'),
        ].find(
          (element) => element.textContent?.trim() === 'Custom' && !element.closest('[hidden]'),
        );
        expect(found).toBeTruthy();
        return found!;
      });
      await userEvent.click(item);
      await waitFor(() => expect(get('close')).toHaveFocus());
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(get('source-trigger')).toHaveFocus());
    },
  );
});

describe('the focus of a dialog that a menu item opened, with a popover in it', () => {
  async function openPopover(keepMounted: boolean) {
    mount(DialogFromItem, { source: 'menu', popover: { keepMounted } });
    await nextTick();
    await userEvent.click(get('source-trigger'));
    await waitFor(() => expect(document.querySelector('[role="menuitem"]')).not.toBe(null));
    await userEvent.click(document.querySelector('[role="menuitem"]')!);
    await waitFor(() => expect(get('close')).toHaveFocus());
    get('popover-trigger').focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(get('close-all')).toHaveFocus());
  }

  test.each([false, true])(
    'goes back to the menu trigger when a button in the popover closes the two (keepMounted: %s)',
    async (keepMounted) => {
      await openPopover(keepMounted);
      await userEvent.keyboard('{Enter}');
      await closed(popupElement);
      await waitFor(() => expect(get('source-trigger')).toHaveFocus());
    },
  );

  test('goes back to the popover trigger, then to the menu trigger, when Escape closes the kept popover and then the dialog', async () => {
    await openPopover(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(get('popover-trigger')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
    await waitFor(() => expect(get('source-trigger')).toHaveFocus());
  });
});

/** Mounts `DialogShownOpen`. Its first dialog is in the page while `scene.shown`. */
function mountShown(shown: boolean, props: Props = {}) {
  const scene = reactive({
    shown,
    open: true,
    portal: true,
    popup: true,
    child: false,
    childKey: 0,
    set: (name: 'shown' | 'child', value: boolean) => (scene[name] = value),
  });
  return { scene, ...mount(DialogShownOpen, { ...props, scene }) };
}

/** Mounts `DialogShownOpen` and opens its first dialog with a key on the opener. */
async function openShown(props: Props = {}) {
  const result = mountShown(false, props);
  await nextTick();
  // A click gives a button no focus in WebKit on macOS.
  get('opener').focus();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(byTestId('child-opener')).toHaveFocus());
  return result;
}

/** Opens the second dialog of `DialogShownOpen` from the first. */
async function openShownChild(props: Props = {}) {
  const result = await openShown(props);
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(byTestId('child-button')).toHaveFocus());
  return result;
}

describe('the focus of a dialog that unmounts while it is open', () => {
  test('goes from a modal dialog to the element that had it before the open, after the page loses `inert`', async () => {
    await openShown();
    expect(get('opener').closest('[inert]')).not.toBe(null);
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
    await waitFor(() => expect(get('opener')).toHaveFocus());
    expect(get('opener').closest('[inert]')).toBe(null);
  });

  test.each([
    { name: 'an element', finalFocus: () => get('other') },
    { name: 'a function', finalFocus: () => () => get('other') },
  ])('goes to the `finalFocus` of the popup: $name', async ({ finalFocus }) => {
    const popup = reactive<Props>({});
    const { scene } = await openShown({ popup });
    popup.finalFocus = finalFocus();
    await nextTick();
    scene.shown = false;
    await closed(popupElement);
    await waitFor(() => expect(get('other')).toHaveFocus());
  });

  test('goes nowhere with `finalFocus` false', async () => {
    const { scene } = await openShown({ popup: { finalFocus: false } });
    scene.shown = false;
    await closed(popupElement);
    await waitSingleFrame();
    expect(document.body).toHaveFocus();
  });

  test('stays on an element outside the popup', async () => {
    const { scene } = await openShown({ modal: false });
    get('other').focus();
    scene.shown = false;
    await closed(popupElement);
    await waitSingleFrame();
    expect(get('other')).toHaveFocus();
  });

  test('stays on a field that takes it at its mount in the same update', async () => {
    const { scene } = await openShown();
    Object.assign(scene, { shown: false, next: 'field' });
    await closed(popupElement);
    await waitSingleFrame();
    expect(get('next')).toHaveFocus();
  });

  test('goes from a nested dialog that unmounts alone to its opener in the parent', async () => {
    const { scene } = await openShownChild();
    scene.child = false;
    await waitFor(() => expect(byTestId('child-popup')).toBe(null));
    await waitFor(() => expect(get('child-opener')).toHaveFocus());
  });

  test.each([
    { name: 'the default', finalFocus: undefined, target: 'opener' },
    { name: 'an element', finalFocus: () => get('other'), target: 'other' },
  ])(
    'goes from a nested dialog that unmounts with its parent to the target of the parent: $name',
    async ({ finalFocus, target }) => {
      const { scene } = await openShownChild({ popup: { finalFocus } });
      scene.shown = false;
      await closed(popupElement);
      await waitFor(() => expect(get(target)).toHaveFocus());
      expect(byTestId('child-popup')).toBe(null);
    },
  );

  test.each([
    { name: 'at once', leave: false, inPlace: false },
    { name: 'after a leave', leave: true, inPlace: false },
    { name: 'after a leave, in place', leave: true, inPlace: true },
  ])(
    'goes from a nested dialog that unmounts with the content of its closed parent to the `finalFocus` of the parent: $name',
    async ({ leave, inPlace }) => {
      const popup = { finalFocus: () => get('other') };
      const { scene } = await openShownChild({ popup, leave, inPlace });
      scene.open = false;
      await closed(popupElement);
      await waitFor(() => expect(get('other')).toHaveFocus());
    },
  );

  test.each([
    { name: 'a nested dialog', childModal: false },
    { name: 'a modal nested dialog', childModal: true },
  ])(
    'goes from $name to the target of the parent when the popup of the parent unmounts with a leave, in which it is inert',
    async ({ childModal }) => {
      const { scene } = await openShownChild({ modal: false, childModal, leave: true });
      scene.popup = false;
      await nextTick();
      expect(get('popup')).toHaveAttribute('inert');
      await closed(popupElement);
      expect(get('opener')).toHaveFocus();
    },
  );

  test('goes from a nested dialog to the target of the parent also after a new popup part replaced its popup', async () => {
    const { scene } = await openShownChild();
    const replaced = get('child-popup');
    scene.childKey += 1;
    await waitFor(() => expect(get('child-popup')).not.toBe(replaced));
    await waitFor(() => expect(get('child-button')).toHaveFocus());
    scene.shown = false;
    await closed(popupElement);
    await waitFor(() => expect(get('opener')).toHaveFocus());
  });

  test('goes back when only the portal unmounts, and into the popup when the portal mounts again', async () => {
    const { scene } = await openShown();
    scene.portal = false;
    await closed(popupElement);
    await waitFor(() => expect(get('opener')).toHaveFocus());
    scene.portal = true;
    await waitFor(() => expect(byTestId('child-opener')).toHaveFocus());
  });

  test('goes back from a dialog that mounts in the update of the unmount to the element that had it before the first', async () => {
    const { scene } = await openShown();
    Object.assign(scene, { shown: false, next: 'dialog' });
    await waitFor(() => expect(byTestId('next')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(byTestId('next')).toBe(null));
    await waitFor(() => expect(get('opener')).toHaveFocus());
  });

  test('goes to an element outside the app when the app unmounts', async () => {
    const outside = document.body.appendChild(document.createElement('button'));
    onTestFinished(() => outside.remove());
    outside.focus();
    const { unmount } = mountShown(true);
    await waitFor(() => expect(byTestId('child-opener')).toHaveFocus());
    unmount();
    await waitFor(() => expect(outside).toHaveFocus());
  });
});

describe('the focus ring of a dialog', () => {
  const ringed = (element: Element) => element.matches(':focus-visible');

  test.each([
    { name: 'an input', markup: '<input aria-label="New">' },
    { name: 'a textarea', markup: '<textarea aria-label="New"></textarea>' },
    { name: 'an element with contenteditable', markup: '<div contenteditable="true">New</div>' },
  ])('a press open gives $name its ring', async ({ markup }) => {
    const { trigger } = await mountTargets(false, {
      initialFocus: () => {
        get('popup').insertAdjacentHTML('beforeend', markup);
        return get('popup').lastElementChild as HTMLElement;
      },
    });
    await userEvent.click(trigger);
    await opened(popupElement);
    await waitFor(() => expect(get('popup').lastElementChild).toHaveFocus());
    expect(ringed(get('popup').lastElementChild!)).toBe(true);
  });

  test.each([
    { name: 'a button', markup: '<button>New</button>' },
    { name: 'a checkbox', markup: '<input type="checkbox" aria-label="New">' },
    { name: 'a range', markup: '<input type="range" aria-label="New">' },
  ])('a press open after Tab gives $name that `initialFocus` names no ring', async ({ markup }) => {
    const { trigger } = await mountTargets(false, {
      initialFocus: () => {
        get('popup').insertAdjacentHTML('beforeend', markup);
        return get('popup').lastElementChild as HTMLElement;
      },
    });
    get('outside-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(trigger);
    await userEvent.click(trigger);
    await opened(popupElement);
    await waitFor(() => expect(get('popup').lastElementChild).toHaveFocus());
    expect(ringed(get('popup').lastElementChild!)).toBe(false);
  });

  test('a touch open after Tab gives the popup no ring', async () => {
    const { trigger } = await mountTargets(false);
    get('outside-before').focus();
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(trigger);
    tapOpen(trigger);
    const popup = await opened(popupElement);
    await waitFor(() => expect(popup).toHaveFocus());
    expect(ringed(popup)).toBe(false);
  });

  // The open gives no interaction, so the browser decides. The first focus comes in a microtask of
  // the `click` of Enter, and each browser gives it the ring (test/measurements/popup.test.ts).
  test('an open by code after a press and a key gives the first focus the ring', async () => {
    const root = reactive<Props>({ open: false });
    root['onUpdate:open'] = (open: boolean) => (root.open = open);
    mount(DialogParts, { root, popup: { initialFocus: () => get('button') } });
    await nextTick();
    const opener = document.getElementById('outside')!;
    await userEvent.click(opener);
    opener.addEventListener('click', () => (root.open = true));
    // WebKit gives a pressed button no focus.
    opener.focus();
    await userEvent.keyboard('{Enter}');
    await opened(popupElement);
    await waitFor(() => expect(get('button')).toHaveFocus());
    expect(ringed(get('button'))).toBe(true);
  });
});

describe('an Escape of a text composition', () => {
  test.each([
    { name: '`isComposing`', init: { isComposing: true, keyCode: 27 } },
    { name: 'the key code 229', init: { isComposing: false, keyCode: 229 } },
  ])('identified by $name closes nothing', async ({ init }) => {
    const log: string[] = [];
    mount(DialogParts, {
      root: { defaultOpen: true, onOpenChange: (open: boolean) => log.push(String(open)) },
    });
    await opened(popupElement);
    await waitFor(() => expect(get('field')).toHaveFocus());
    get('field').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init }),
    );
    await nextTick();
    expect(byTestId('popup')).not.toBe(null);
    expect(log).toEqual([]);
  });

  test('a composition that ends with no `compositionend` lets the next Escape close', async () => {
    mount(DialogParts, { root: { defaultOpen: true } });
    await opened(popupElement);
    await waitFor(() => expect(get('field')).toHaveFocus());
    get('field').dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    await userEvent.keyboard('{Escape}');
    await closed(popupElement);
  });
});
