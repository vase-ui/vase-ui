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
