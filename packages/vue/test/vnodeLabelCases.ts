import { inject } from 'vitest';

// Virtual DOM apps also accept functions that return vnodes.
export function vnodeLabelCases<T>(row: T): T[] {
  return inject('app').startsWith('vdom') ? [row] : [];
}
