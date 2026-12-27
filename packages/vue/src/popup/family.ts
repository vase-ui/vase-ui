import { computed, inject, provide, type InjectionKey } from 'vue';
import type { usePlacement } from './placement';
import type { PopupHandle, PopupRoot } from './root';
import { useHandleRoot } from './trigger';

/**
 * What a popup family gives to its parts: the context of its root, a mark of its portal and the
 * placement of its positioner. A part with no such parent throws an error that names it.
 */
export function popupFamily<Context extends { readonly root: PopupRoot }>(
  family: string,
  errors: {
    root(part: string): Error;
    trigger(): Error;
    portal(part: string): Error;
    positioner(part: string): Error;
  },
) {
  const key = <T>(part: string): InjectionKey<T> =>
    Symbol(process.env.NODE_ENV !== 'production' ? `${family} ${part}` : undefined);
  const rootKey = key<Context>('root');
  const portalKey = key<true>('portal');
  const positionerKey = key<ReturnType<typeof usePlacement>>('positioner');
  const contexts = new WeakMap<PopupRoot, Context>();

  return {
    provideRoot: (context: Context) => {
      contexts.set(context.root, context);
      provide(rootKey, context);
    },
    injectRootIfAny: () => inject(rootKey, null),
    injectRoot: (part: string) => {
      const context = inject(rootKey, null);
      if (!context) throw errors.root(part);
      return context;
    },
    /**
     * The root of a trigger: the root of its `handle`, else the root around it. A trigger with a
     * `handle` and no mounted root is closed.
     */
    useTriggerRoot: (handle: () => PopupHandle | undefined) => {
      const injected = inject(rootKey, null);
      if (!injected && !handle()) throw errors.trigger();
      const handleRoot = useHandleRoot(handle);
      return computed(() => {
        if (!handle()) return injected;
        const root = handleRoot.value;
        return root ? (contexts.get(root) ?? null) : null;
      });
    },
    providePortal: () => provide(portalKey, true),
    /** The positioner and the backdrop need a portal of their root. */
    injectPortal: (part: string) => {
      if (!inject(portalKey, false)) throw errors.portal(part);
    },
    providePositioner: (placement: ReturnType<typeof usePlacement>) =>
      provide(positionerKey, placement),
    injectPositioner: (part: string) => {
      const placement = inject(positionerKey, null);
      if (!placement) throw errors.positioner(part);
      return placement;
    },
  };
}
