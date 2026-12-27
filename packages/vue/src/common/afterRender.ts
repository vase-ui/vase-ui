import { nextTick } from 'vue';

/**
 * Runs `callback` after the render of each change that the listeners of the event make. `nextTick`
 * alone runs before the render of a change that a later listener of the same event makes
 * (test/measurements/input.test.ts). The render can unmount the part, and `callback` still runs.
 */
export function afterRender(callback: () => void): Promise<void> {
  return Promise.resolve()
    .then(() => nextTick())
    .then(callback);
}
