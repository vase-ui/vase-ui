import { watch, type Ref } from 'vue';
import { useElement } from '../common/element';
import type { Align, Side, usePlacement } from './placement';

/** The element of an arrow part and its attributes. */
export function useArrowPart({
  side,
  align,
  arrow,
}: {
  readonly side: Readonly<Ref<Side | 'none'>>;
  readonly align: Readonly<Ref<Align>>;
  readonly arrow: ReturnType<typeof usePlacement>['arrow'];
}) {
  const { element, setElement } = useElement<HTMLElement>();
  watch(
    element,
    (current, _, onCleanup) => {
      if (current) onCleanup(arrow.addElement(current));
    },
    { immediate: true },
  );
  return {
    element,
    setElement,
    attributes: () => ({
      'aria-hidden': 'true',
      style: arrow.style.value,
      'data-side': side.value,
      'data-align': align.value,
      'data-uncentered': arrow.uncentered.value ? '' : undefined,
    }),
  };
}
