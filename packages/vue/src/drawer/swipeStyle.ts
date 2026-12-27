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
    ([target, variables], _, onCleanup) => {
      style = variables;
      if (!target) return;
      const write = () => {
        const given = Object(normalizeStyle([attrs.style])) as object;
        for (const [name, value] of Object.entries(variables)) {
          if (!(name in given)) target.style.setProperty(name, String(value ?? ''));
        }
        // happy-dom gives a record for a write of the same value too.
        observer.takeRecords();
      };
      // A component in `as` or in the `element` slot can render itself. It then writes the style of
      // the last render of the part again (test/measurements/drawer.test.ts), and no hook of the part
      // sees the render of a deeper component. The observer runs before the next paint.
      const observer = new MutationObserver(write);
      observer.observe(target, { attributeFilter: ['style'] });
      write();
      onCleanup(() => observer.disconnect());
    },
    { immediate: true },
  );
  return () => style;
}
