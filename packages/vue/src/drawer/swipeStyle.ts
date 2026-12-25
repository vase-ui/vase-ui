import { normalizeStyle, useAttrs, watch, type Ref } from 'vue';

type SwipeStyle = Record<string, string | number | undefined>;

/**
 * Writes the variables that `read` gives on the element of a part, because a swipe changes them at
 * each move and a render of the part renders its slots too. Gives the last variables without
 * tracking, for the render of the part. A variable in the `style` of the developer wins.
 */
export function useSwipeStyle(
  element: Readonly<Ref<HTMLElement | null>>,
  read: () => SwipeStyle,
): () => SwipeStyle {
  const attrs = useAttrs();
  let style: SwipeStyle = {};
  watch(
    [element, read] as const,
    ([target, variables]) => {
      style = variables;
      if (!target) return;
      const given = Object(normalizeStyle([attrs.style])) as object;
      for (const [name, value] of Object.entries(style)) {
        if (!(name in given)) target.style.setProperty(name, String(value ?? ''));
      }
    },
    { immediate: true },
  );
  return () => style;
}
