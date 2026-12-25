/**
 * For an F6 at the end of a component that loops the focus: the function that moves the focus to
 * the other end. The component calls it when no listener of the page takes the key. A listener that
 * takes the key can call it at a later F6, so that the focus goes on from there.
 */
export const f6Loops = new WeakMap<KeyboardEvent, () => void>();
