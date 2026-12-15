import { describe, expect, it } from 'vitest';
import { reactive } from 'vue';
import { userEvent } from 'vitest/browser';
import { flushMicrotasks, screen } from '#test-utils';
import '../../../docs/demos/tailwind.css';
import FormsParts from './fixtures/FormsParts.vue';
import FormsWrappers from './fixtures/FormsWrappers.vue';
import { mount } from './render';

describe('the wrappers of the Forms demos', () => {
  it('gives the #item slot to Combobox.List', async () => {
    mount(FormsWrappers);

    await userEvent.click(screen.getByRole('combobox', { name: 'Region' }));

    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(27);
    expect(options[0]).toHaveTextContent('us-central-1');
    expect(getComputedStyle(options[0]).display).toBe('grid');
  });

  it('gives the #item slot to Autocomplete.List', async () => {
    mount(FormsWrappers);

    await userEvent.click(screen.getByRole('combobox', { name: 'Container image' }));
    await userEvent.keyboard('n');

    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(3);
    expect(options[0]).toHaveTextContent('nginx:1.29-alpine');
    expect(options[0]).toHaveTextContent('docker.io/library/nginx:1.29-alpine');
    expect(getComputedStyle(options[0]).flexDirection).toBe('column');
  });

  it('gives the props and the content of the element slot of Fieldset.Root to the wrapper, and puts the class of the wrapper first', () => {
    mount(FormsWrappers);

    const group = screen.getByRole('group', { name: 'Scaling threshold' });
    expect(group.tagName).toBe('DIV');
    expect(group.className).toBe('grid grid-cols-2 w-full gap-y-2');
    expect(group.querySelectorAll('input[type="range"]')).toHaveLength(2);
    expect(screen.getByRole('radiogroup', { name: 'Storage type' }).className).toBe(
      'flex w-full flex-row items-start gap-1 text-neutral-950 dark:text-white gap-4',
    );
  });

  it.each(['slider', 'radios', 'checkboxes'])(
    'exposes the element of %s through Fieldset.Root',
    (group) => {
      const { exposed } = mount(FormsParts);

      expect(exposed[group].element).toBe(screen.getByTestId(group));
    },
  );

  it('forwards the part attribute to the button', () => {
    mount(FormsParts);

    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('part', 'action');
  });

  it('gives a slot that the caller adds after the mount to the part', async () => {
    const scene = reactive({ withElementSlot: false });
    mount(FormsWrappers, { scene });

    expect(screen.getByTestId('description').tagName).toBe('P');
    expect(screen.getByTestId('description')).toHaveTextContent('plain');

    scene.withElementSlot = true;
    await flushMicrotasks();

    expect(screen.getByTestId('description').tagName).toBe('SPAN');
    expect(screen.getByTestId('description')).toHaveTextContent('custom');
    expect(screen.getByTestId('description')).toHaveClass('text-sm');
  });

  it('gives the clear button of Combobox a name', async () => {
    mount(FormsWrappers);

    await userEvent.click(screen.getByRole('combobox', { name: 'Region' }));
    await userEvent.click(await screen.findByRole('option', { name: 'us-central-1' }));

    expect(await screen.findByRole('button', { name: 'Clear selection' })).toBeVisible();
  });

  it('gives the element slot to Combobox.Clear and Combobox.Empty', () => {
    mount(FormsWrappers, { clearAndEmpty: true });

    expect(screen.getByTestId('clear')).toHaveAttribute('aria-label', 'Clear selection');
    expect(screen.getByTestId('empty')).toHaveAttribute('role', 'status');
  });
});
