import { expect, it } from 'vitest';
import { nextTick } from 'vue';
import { flushMicrotasks, screen } from '#test-utils';
import LateText from './fixtures/LateText.vue';
import { mount } from './render';

it('shows the last state of a component that writes state after two ticks', async () => {
  mount(LateText, {
    async wait() {
      await nextTick();
      await nextTick();
    },
  });
  const button = screen.getByRole('button');

  button.click();
  await nextTick();
  expect(button).toHaveTextContent('start');

  await flushMicrotasks();
  expect(button).toHaveTextContent('end');
});
