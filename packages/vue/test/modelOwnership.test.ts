import { expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { reactive } from 'vue';
import { flushMicrotasks, screen } from '#test-utils';
import DefaultModel from './fixtures/DefaultModel.vue';
import InputModel from './fixtures/InputModel.vue';
import { mount } from './render';

it('VUE-141: Input keeps the last parent text and accepts typed edits after release', async () => {
  const scene = reactive<{ value?: string; hint: string }>({ value: 'first', hint: 'before' });
  const updates = vi.fn();
  mount(InputModel, { scene, updates });
  const input = screen.getByRole<HTMLInputElement>('textbox');
  scene.value = 'parent';
  await flushMicrotasks();
  expect(input).toHaveValue('parent');

  scene.value = undefined;
  await flushMicrotasks();
  expect(input).toHaveValue('parent');
  expect(updates).not.toHaveBeenCalled();
  await userEvent.type(input, '{End}x');
  expect(updates).toHaveBeenLastCalledWith('parentx');
  scene.hint = 'after';
  await flushMicrotasks();
  expect(input).toHaveValue('parentx');
  // A native reset gives the value of the mount.
  input.form?.reset();
  await new Promise((resolve) => setTimeout(resolve));
  await flushMicrotasks();
  expect(input).toHaveValue('first');
});

it('binds the group, pressed and checked values with the default model', async () => {
  const { root } = mount(DefaultModel);
  const italic = screen.getByRole('button', { name: 'Italic' });
  const email = screen.getByRole('switch', { name: 'Email' });
  const output = screen.getByRole('status');
  const form = root.querySelector('form')!;

  expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true');
  expect(new FormData(form).get('notifications')).toBe('email');
  await userEvent.click(italic);
  expect(italic).toHaveAttribute('aria-pressed', 'true');
  expect(output).toHaveTextContent('bold,italic / true / true');

  await userEvent.click(email);
  expect(email).not.toBeChecked();
  expect(new FormData(form).has('notifications')).toBe(false);
  expect(output).toHaveTextContent('bold,italic / true / false');
});
