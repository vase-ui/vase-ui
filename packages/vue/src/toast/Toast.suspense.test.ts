import { expect, vi } from 'vitest';
import ToastPendingViewport from '../../test/fixtures/ToastPendingViewport.vue';
import ToastSuspense from '../../test/fixtures/ToastSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';
import { Toast } from './index';

suspenseTest(
  'a toast loses the labels that Suspense discards and a discarded root does not block onRemove',
  async () => {
    const onRemove = vi.fn();
    const { discard, root } = await mountPending(ToastSuspense, { onRemove });
    await discard();
    expect(root.querySelector('[role=dialog]')).not.toHaveAttribute('aria-labelledby');
    expect(root.querySelector('[role=dialog]')).not.toHaveAttribute('aria-describedby');
    root.querySelector('button')!.click();
    expect(onRemove).toHaveBeenCalledOnce();
  },
);

suspenseTest('the visible viewport announces an alert after a discard', async () => {
  const manager = Toast.createToastManager();
  const { discard } = await mountPending(ToastPendingViewport, { manager });
  await discard();
  manager.add({ title: 'Message', priority: 'high', timeout: 0 });
  await waitFor(() => expect(document.querySelector('[role=alert]')).toHaveTextContent('Message'));
});
