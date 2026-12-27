import { afterEach, expect, describe, it } from 'vitest';
import { fireEvent, screen } from '#test-utils';
import LateText from './fixtures/LateText.vue';
import { mount } from './render';

describe('fireEvent', () => {
  afterEach(() => document.body.replaceChildren());

  function addButton(onClick: (event: Event) => void) {
    const button = document.body.appendChild(document.createElement('button'));
    button.addEventListener('click', onClick);
    return button;
  }

  it('resolves to false when a listener prevents the default action', async () => {
    const button = addButton((event) => event.preventDefault());

    expect(await fireEvent.click(button)).toBe(false);
  });

  it('resolves to true when no listener prevents the default action', async () => {
    const button = addButton(() => {});

    expect(await fireEvent.click(button)).toBe(true);
  });

  it('shows a state change in the DOM when the call resolves', async () => {
    // The state changes after the dispatch returns.
    mount(LateText, { wait: () => Promise.resolve() });
    const button = screen.getByRole('button');

    expect(button).toHaveTextContent('start');

    await fireEvent.click(button);

    expect(button).toHaveTextContent('end');
  });
});
