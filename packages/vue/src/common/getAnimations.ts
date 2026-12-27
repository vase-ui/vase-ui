/**
 * The animations of the element. The result is empty with no element, and in a DOM that has no
 * `getAnimations`, such as jsdom.
 */
export function getAnimations(
  element: Element | null | undefined,
  options?: GetAnimationsOptions,
): Animation[] {
  return element?.getAnimations?.(options) ?? [];
}

/**
 * Resolves when the animations of the element end. An animation that cannot end by itself holds
 * nothing: a paused one, one that repeats with no end, and one that a scroll drives. The end time
 * of the last one is a `CSSUnitValue` in percent
 * (https://drafts.csswg.org/web-animations-2/#dom-computedeffecttiming-endtime). A cancelled animation
 * rejects its promise, and one that ended and fills forwards has a resolved one.
 */
export async function whenAnimationsEnd(element: Element | null | undefined) {
  const ending = getAnimations(element).filter(
    ({ playState, effect }) =>
      playState !== 'paused' && Number.isFinite(effect?.getComputedTiming().endTime),
  );
  await Promise.allSettled(ending.map((animation) => animation.finished));
}
