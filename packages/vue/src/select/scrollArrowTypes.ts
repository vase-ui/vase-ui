import type { HTMLAttributes } from 'vue';
import type { AsProps } from '../common/element';
import type { Side } from '../popup/placement';

export interface SelectScrollArrowProps
  extends AsProps, /* @vue-ignore */ Omit<HTMLAttributes, 'as'> {
  /**
   * The arrow stays in the DOM, with `hidden`, while the list cannot scroll in its direction.
   * @default false
   */
  keepMounted?: boolean | undefined;
}

export interface SelectScrollArrowState {
  direction: 'up' | 'down';
  /** The list can scroll in the direction of the arrow. */
  visible: boolean;
  side: Side | 'none';
}
