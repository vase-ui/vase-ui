import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { mount } from './render';
import { finishAnimations, flushMicrotasks, screen, waitFor } from '#test-utils';
import MotionVDialog from './fixtures/MotionVDialog.vue';

describe('a popup with a motion-v component', () => {
  it('runs the enter of a dialog once with no `appear`, keeps the popup while motion-v animates its leave in the JavaScript hooks of <Transition>, and removes it at the end', async () => {
    const enter = vi.fn();
    const afterEnter = vi.fn();
    const afterLeave = vi.fn();
    // Each animation lasts until the case ends it, so a stall of the page cannot end the leave
    // before the checks.
    mount(MotionVDialog, {
      duration: 100,
      onEnter: enter,
      onAfterEnter: afterEnter,
      onAfterLeave: afterLeave,
    });
    const popup = await screen.findByTestId('popup');
    await finishAnimations(popup);
    await waitFor(() => {
      expect(afterEnter).toHaveBeenCalledTimes(1);
    });
    expect(enter).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Escape}');
    await flushMicrotasks();
    expect(popup.isConnected).toBe(true);
    expect(afterLeave).not.toHaveBeenCalled();
    await finishAnimations(popup);
    await waitFor(() => {
      expect(afterLeave).toHaveBeenCalledTimes(1);
    });
    expect(popup.isConnected).toBe(false);
  });
});
