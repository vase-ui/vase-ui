import { configDefaults } from 'vitest/config';

export const browserFiles = {
  include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}'],
  exclude: [...configDefaults.exclude, '**/*.node.test.{ts,tsx}'],
};
