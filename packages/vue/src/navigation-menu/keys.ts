import { inject, onScopeDispose, provide, type InjectionKey, type Ref } from 'vue';
import { focusFirst, keyTargets } from '../common/keys';
import { ownerWindow } from '../common/owner';

/** A `List` that is not nested, or a `Content`: the arrow keys move the focus between its items. */
interface KeyGroup {
  add(element: () => HTMLElement | null): () => void;
}

const keyGroupKey: InjectionKey<KeyGroup> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'navigation menu key group' : undefined,
);

/**
 * Makes a key group for the triggers and the links below the part. A list moves on the axis of its
 * orientation, with no loop, and stops each such key of its items. A content moves on both axes,
 * with a loop.
 */
export function useKeyGroup(options: { orientation: () => 'horizontal' | 'vertical' | 'both' }) {
  const items: (() => HTMLElement | null)[] = [];
  provide(keyGroupKey, {
    add(element) {
      items.push(element);
      return () => {
        const index = items.indexOf(element);
        if (index !== -1) items.splice(index, 1);
      };
    },
  });

  return function onKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    const elements = items.map((item) => item()).filter((element) => !!element);
    if (!elements.includes(target)) return;
    const orientation = options.orientation();
    // In a content, the right and down keys go on, and the left and up keys go back.
    const both = orientation === 'both';
    const targets = keyTargets(event.key, target, elements, {
      orientation,
      rtl:
        !both &&
        ownerWindow(target).getComputedStyle(event.currentTarget as Element).direction === 'rtl',
      loop: both,
    });
    if (!targets) return;
    event.stopPropagation();
    if (targets.length === 0) return;
    event.preventDefault();
    focusFirst(targets);
  };
}

/** Adds the element of a trigger or a link to the nearest key group above it. */
export function useKeyGroupItem(element: Readonly<Ref<HTMLElement | null>>) {
  const group = inject(keyGroupKey, null);
  if (!group) return;
  onScopeDispose(group.add(() => element.value));
}
