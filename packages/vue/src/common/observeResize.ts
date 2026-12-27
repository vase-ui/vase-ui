/**
 * Calls `callback` in the frame after the observation starts, and in the frame after each resize of
 * an element. A change of the layout during the delivery of a `ResizeObserver` can resize an
 * observed element or its ancestor, which is a resize loop error
 * (test/measurements/resizable.test.ts, "a ResizeObserver callback that changes the size of the
 * items that it observes"). A DOM with no `ResizeObserver`, such as jsdom, resizes nothing, so it
 * gets no call. The returned function stops the observation.
 */
export function observeResize(
  elements: Iterable<Element | null | undefined>,
  callback: () => void,
): () => void {
  if (typeof ResizeObserver === 'undefined') return () => {};
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(callback);
  });
  for (const element of elements) if (element) observer.observe(element);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
