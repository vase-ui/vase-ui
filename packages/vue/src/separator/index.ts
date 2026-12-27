import SeparatorComponent from './Separator.vue';
import type * as T from './types';

/**
 * A separator element accessible to screen readers.
 * Renders a `<div>` element.
 * @selector `[aria-orientation="vertical"]` The separator is vertical.
 */
export const Separator: typeof SeparatorComponent = SeparatorComponent;
export namespace Separator {
  export type Props = T.SeparatorProps;
  export type State = T.SeparatorState;
}

export type * from './types';
