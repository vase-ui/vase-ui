import { inject } from 'vitest';

// A label function needs the virtual DOM runtime, even if it returns text.
export function vnodeLabelCases<T>(row: T): T[] {
  return inject('app') !== 'vapor' ? [row] : [];
}
