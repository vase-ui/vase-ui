/**
 * The result of `checkVisibility` of the element. The result is `true` in a DOM that has no such
 * method, such as jsdom.
 */
export function checkVisibility(element: Element, options?: CheckVisibilityOptions): boolean {
  return element.checkVisibility?.(options) ?? true;
}
