import { describe, expect, test } from 'vitest';
import { nextTick } from 'vue';
import ToastServer from '../../test/fixtures/ToastServer.vue';
import { hydrate, renderOnServer } from '../../test/render';
import { vnodeLabelCases } from '../../test/vnodeLabelCases';
import { waitFor } from '../../test/waitFor';

describe('server render and hydration', () => {
  test('a viewport in place is in the server HTML with the toasts of a setup: the variables with no height, no sentinel and no alert', async () => {
    const root = await renderOnServer('ToastServer');
    const viewport = root.querySelector('[role="region"]')!;
    expect(viewport).not.toHaveAttribute('aria-live');
    for (const toast of viewport.querySelectorAll('[data-id]')) {
      expect(toast).toHaveAttribute('role', 'group');
      expect(toast).not.toHaveAttribute('aria-hidden');
    }
    const toast = root.querySelector<HTMLElement>('[data-id="b"]')!;
    expect(toast.style.getPropertyValue('--toast-index')).toBe('0');
    expect(toast.style.getPropertyValue('--toast-offset-y')).toBe('0px');
    expect(toast.style.getPropertyValue('--toast-height')).toBe('');
    expect(toast.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
    expect(root.querySelector('[data-id="a"] h2 strong')).toHaveTextContent('Bold');
    expect(viewport.querySelector('span[tabindex="0"]')).toBe(null);
    expect(root.querySelector('[role="alert"]')).toBe(null);
  });

  test('the group names and description refer to the same labels before and after hydration', async () => {
    const root = await renderOnServer('ToastServer');
    const plain = root.querySelector('[data-id="b"]')!;
    const bold = root.querySelector('[data-id="a"]')!;
    const titleId = bold.querySelector('h2')!.id;
    const descriptionId = bold.querySelector('p')!.id;
    const check = () => {
      expect(plain).toHaveAccessibleName('Plain');
      expect(plain).not.toHaveAttribute('aria-describedby');
      expect(bold).toHaveAttribute('aria-labelledby', titleId);
      expect(bold).toHaveAttribute('aria-describedby', descriptionId);
      expect(bold).toHaveAccessibleName('Bold');
      expect(bold).toHaveAccessibleDescription('Saved');
    };
    check();
    hydrate(ToastServer, {}, root);
    await nextTick();
    check();
  });

  test('the server example names slot labels with custom IDs before and after hydration', async () => {
    const props = { custom: true };
    const root = await renderOnServer('ToastServer', props);
    const group = root.querySelector('[role="group"]')!;
    const check = () => {
      expect(group).toHaveAttribute('aria-labelledby', 'upload-title');
      expect(group).toHaveAttribute('aria-describedby', 'upload-description');
      expect(group).toHaveAccessibleName('Upload complete');
      expect(group).toHaveAccessibleDescription('Report saved');
    };
    check();
    hydrate(ToastServer, props, root);
    await nextTick();
    check();
  });

  test('a viewport in a portal is not in the server HTML', async () => {
    const root = await renderOnServer('ToastServer', { portal: true });
    expect(root.querySelector('[role="region"]')).toBe(null);
  });

  test.each([
    { name: 'component', props: {} },
    ...vnodeLabelCases({ name: 'function', props: { functionTitle: true } }),
  ])(
    'hydrates a title $name in place and announces the setup add as plain text',
    async ({ props }) => {
      const root = await renderOnServer('ToastServer', props);
      const toast = root.querySelector('[data-id="a"]')!;
      const title = toast.querySelector('h2 strong');
      const description = toast.querySelector('p em');
      const action = toast.querySelector('button span');
      expect(title).toHaveTextContent('Bold');
      expect(description).toHaveTextContent('Saved');
      expect(action).toHaveTextContent('Save failed');
      hydrate(ToastServer, props, root);
      await nextTick();
      expect(root.querySelector('[data-id="a"]')).toBe(toast);
      expect(toast.querySelector('h2 strong')).toBe(title);
      expect(toast.querySelector('p em')).toBe(description);
      expect(toast.querySelector('button span')).toBe(action);
      const alert = await waitFor(() => {
        const found = root.querySelector('[role="alert"]');
        expect(found).not.toBe(null);
        return found!;
      });
      expect(alert.childElementCount).toBe(0);
      expect(alert.textContent).toBe('Bold Saved');
    },
  );

  test('a manager of a module gives no toast to a server render, also in a second render', async () => {
    for (let render = 0; render < 2; render += 1) {
      const root = await renderOnServer('ToastSharedManager');
      expect(root.querySelector('[role="region"]')).not.toBe(null);
      expect(root.querySelector('[data-id]')).toBe(null);
    }
  });
});
