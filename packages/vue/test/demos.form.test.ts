/// <reference types="vite/client" />
import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { Component } from 'vue';
import { screen } from '#test-utils';
import { mount } from './render';
import { waitFor } from './waitFor';

const demos = import.meta.glob<{ default: Component }>(
  '../../../docs/demos/form/{hero,zod}/{css-modules,tailwind}/index.vue',
  { eager: true },
);

// The answer to each value of `values` is `error`.
const scenes = {
  hero: {
    label: 'Homepage',
    values: ['https://example.com', 'https://www.example.com'],
    error: 'The example domain is not allowed',
  },
  zod: { label: 'Age', values: ['ten', 'eleven'], error: 'Age must be a number' },
};

test.each(
  Object.entries(demos).map(([path, { default: Demo }]) => {
    const [, name, variant] = /form\/(hero|zod)\/([^/]+)/.exec(path)!;
    return { name: name as keyof typeof scenes, variant, Demo };
  }),
)(
  'the form demo $name ($variant) can be sent again after an edit removes its error',
  async ({ name, Demo }) => {
    const { label, values, error } = scenes[name];
    mount(Demo);
    if (name === 'zod') await userEvent.fill(screen.getByLabelText('Name'), 'Ann');
    for (const value of values) {
      await userEvent.fill(screen.getByLabelText(label), value);
      expect(screen.queryByText(error)).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
      await waitFor(() => expect(screen.getByText(error)).toBeVisible());
    }
  },
);
