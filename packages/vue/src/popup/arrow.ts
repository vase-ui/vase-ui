import { watch, type Ref } from 'vue';
import { useElement } from '../common/element';
import type { Align, Side, usePlacement } from './placement';

/** What an arrow part takes from the placement of its positioner. */
interface ArrowPlacement {
  readonly side: Readonly<Ref<Side | 'none'>>;
  readonly align: Readonly<Ref<Align>>;
  readonly arrow: ReturnType<typeof usePlacement>['arrow'];
}

/** The element of an arrow part, which the placement has while it is mounted. */
export function useArrowPart({ arrow }: ArrowPlacement) {
  const { element, setElement } = useElement<HTMLElement>();
  watch(
    element,
    (current, _, onCleanup) => {
      if (current) onCleanup(arrow.addElement(current));
    },
    { immediate: true },
  );
  return { element, setElement };
}

/** The attributes of an arrow part, as one object. */
export function arrowAttributes({ side, align, arrow }: ArrowPlacement) {
  return {
    'aria-hidden': 'true',
    style: arrow.style.value,
    'data-side': side.value,
    'data-align': align.value,
    'data-uncentered': arrow.uncentered.value ? '' : undefined,
  };
}
