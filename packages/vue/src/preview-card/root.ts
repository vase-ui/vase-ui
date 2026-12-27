import { shallowRef, watch, type ShallowRef } from 'vue';
import { createError } from '../common/createError';
import { popupFamily } from '../popup/family';
import { isInPopup, useLayer, type Layer } from '../popup/layer';
import {
  PopupHandle,
  useCloseWhenTriggerLeaves,
  usePopupRoot,
  type PopupRoot,
} from '../popup/root';
import type { ViewportSizes } from '../popup/viewport';
import { hoveredLineOf, type Line } from './line';
import type {
  PreviewCardRootChangeEventDetails,
  PreviewCardRootChangeEventReason,
  PreviewCardRootProps,
} from './types';

/** Opens and closes a preview card from code, and connects triggers outside the root to it. */
export class PreviewCardHandle<Payload = unknown> extends PopupHandle<Payload> {}

/** Makes a handle. `new PreviewCard.Handle()` makes the same object. */
export function createHandle<Payload = unknown>() {
  return new PreviewCardHandle<Payload>();
}

/** What `PreviewCard.Root` gives to its parts. The properties are reactive. */
export interface PreviewCardRootContext<Payload = unknown> {
  readonly root: PopupRoot<Payload>;
  readonly layer: Layer;
  /** The line of a wrapped link that the pointer was on at the open by hover. */
  readonly line: Line | null;
  /** The element is in the popup or in a popup above it. */
  inside(element: Element): boolean;
  viewport: ShallowRef<ViewportSizes | null>;
}

const family = /* @__PURE__ */ popupFamily<PreviewCardRootContext>('PreviewCard', {
  root: (part) => createError(47, part),
  trigger: () => createError(48),
  portal: (part) => createError(50, part),
  positioner: (part) => createError(49, part),
});
export const { providePortal, injectPortal, providePositioner, injectPositioner } = family;
export const { injectRoot: injectPreviewCardRoot, useTriggerRoot } = family;

/**
 * The `instant` state of a popup that opens on hover: `'focus'` after an open by the focus,
 * `'dismiss'` after a close by Escape, none after a hover or a change by code. Each other reason
 * keeps the value.
 */
export function hoverPopupInstant(open: boolean, reason: string, instant: string | undefined) {
  if (open && reason === 'trigger-focus') return 'focus';
  if (!open && reason === 'escape-key') return 'dismiss';
  if (reason === 'trigger-hover' || reason === 'imperative-action') return undefined;
  return instant;
}

export function usePreviewCardRoot<Payload>(
  props: Required<Pick<PreviewCardRootProps<Payload>, 'defaultOpen' | 'defaultTriggerId'>> &
    PreviewCardRootProps<Payload>,
  emit: {
    (event: 'openChange', open: boolean, details: PreviewCardRootChangeEventDetails): void;
    (event: 'update:open', open: boolean): void;
    (event: 'update:triggerId', id: string | null): void;
  },
) {
  const line = shallowRef<Line | null>(null);
  const root: PopupRoot<Payload> = usePopupRoot<Payload>({
    name: 'PreviewCard',
    open: () => props.open,
    defaultOpen: props.defaultOpen,
    triggerId: () => props.triggerId,
    defaultTriggerId: props.defaultTriggerId,
    handle: () => props.handle,
    emitChange(open, details) {
      emit('openChange', open, details as PreviewCardRootChangeEventDetails);
      if (!open || details.isCanceled) return;
      line.value =
        details.reason === 'trigger-hover' && details.trigger
          ? hoveredLineOf(details.trigger)
          : null;
    },
    emitOpen: (open) => emit('update:open', open),
    emitTriggerId: (id) => emit('update:triggerId', id),
    instantOf: (open, reason) => hoverPopupInstant(open, reason, root.instant),
  });
  watch(
    () => root.open,
    (open) => {
      if (!open) line.value = null;
    },
    { flush: 'sync' },
  );

  const layer = useLayer(root, () => ({
    escape: true,
    outsidePress: true,
    focusOut: false,
    pressStart: false,
    block: false,
    hide: false,
    trap: false,
    lockScroll: false,
    triggerInUse: true,
  }));
  useCloseWhenTriggerLeaves(root);

  const context: PreviewCardRootContext<Payload> = {
    root,
    layer,
    get line() {
      return line.value;
    },
    inside: (element) => isInPopup(layer, element),
    viewport: shallowRef(null),
  };
  family.provideRoot(context);

  return {
    root,
    /** Asks for a close with the reason `'imperative-action'`. */
    close() {
      root.request(
        false,
        'imperative-action' satisfies PreviewCardRootChangeEventReason,
        new Event('vase-ui'),
      );
    },
  };
}
