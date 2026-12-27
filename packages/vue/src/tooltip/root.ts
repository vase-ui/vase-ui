import { computed, shallowRef, watch, type ShallowRef } from 'vue';
import { createError } from '../common/createError';
import { popupFamily } from '../popup/family';
import { useLayer, type Layer } from '../popup/layer';
import {
  PopupHandle,
  useCloseWhenTriggerLeaves,
  usePopupRoot,
  type PopupRoot,
} from '../popup/root';
import type { ViewportSizes } from '../popup/viewport';
import { useCursorAnchor } from './cursor';
import { injectGroup, useGroupMember } from './group';
import type {
  TooltipInstant,
  TooltipRootChangeEventDetails,
  TooltipRootChangeEventReason,
  TooltipRootProps,
} from './types';

/** Opens and closes a tooltip from code, and connects triggers outside the root to it. */
export class TooltipHandle<Payload = unknown> extends PopupHandle<Payload> {}

/** Makes a handle. `new Tooltip.Handle()` makes the same object. */
export function createHandle<Payload = unknown>() {
  return new TooltipHandle<Payload>();
}

/** What `Tooltip.Root` gives to its parts. The properties are reactive. */
export interface TooltipRootContext<Payload = unknown> {
  readonly root: PopupRoot<Payload>;
  readonly layer: Layer;
  readonly disabled: boolean;
  /** The pointer can rest on the popup. */
  readonly hoverable: boolean;
  readonly trackCursorAxis: 'none' | 'x' | 'y' | 'both';
  readonly instant: TooltipInstant;
  readonly cursor: ReturnType<typeof useCursorAnchor>;
  viewport: ShallowRef<ViewportSizes | null>;
}

const family = /* @__PURE__ */ popupFamily<TooltipRootContext>('Tooltip', {
  root: (part) => createError(72, part),
  trigger: () => createError(73),
  portal: (part) => createError(75, part),
  positioner: (part) => createError(74, part),
});
export const { providePortal, injectPortal, providePositioner, injectPositioner } = family;
export const { injectRoot: injectTooltipRoot, useTriggerRoot } = family;

/**
 * The `pointerover` and `focusin` events that a trigger in another trigger got first. The outer
 * trigger gets the same event object, also across an open shadow root
 * (test/measurements/tooltip.test.ts).
 */
export const innerTriggerEvents = new WeakSet<Event>();

/**
 * The `instant` state of a change of a popup that opens on hover: `'focus'` after an open by the
 * focus, `'dismiss'` after a close by Escape or by a press on the trigger. A change by the hover or
 * by code removes the value, and each other change keeps it.
 */
export function hoverPopupInstant(open: boolean, reason: string, previous: string | undefined) {
  if (open && reason === 'trigger-focus') return 'focus';
  if (!open && (reason === 'trigger-press' || reason === 'escape-key')) return 'dismiss';
  if (reason === 'trigger-hover' || reason === 'imperative-action') return undefined;
  return previous;
}

export function useTooltipRoot<Payload>(
  props: Required<
    Pick<
      TooltipRootProps<Payload>,
      'defaultOpen' | 'defaultTriggerId' | 'disabled' | 'disableHoverablePopup' | 'trackCursorAxis'
    >
  > &
    TooltipRootProps<Payload>,
  emit: {
    (event: 'openChange', open: boolean, details: TooltipRootChangeEventDetails): void;
    (event: 'update:open', open: boolean): void;
    (event: 'update:triggerId', id: string | null): void;
  },
) {
  const root: PopupRoot<Payload> = usePopupRoot<Payload>({
    name: 'Tooltip',
    open: () => props.open,
    defaultOpen: props.defaultOpen,
    triggerId: () => props.triggerId,
    defaultTriggerId: props.defaultTriggerId,
    handle: () => props.handle,
    disabled: () => props.disabled,
    emitChange: (open, details) =>
      emit('openChange', open, details as TooltipRootChangeEventDetails),
    emitOpen: (open) => emit('update:open', open),
    emitTriggerId: (id) => emit('update:triggerId', id),
    instantOf: (open, reason) => hoverPopupInstant(open, reason, root.instant),
  });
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

  // A tooltip that opens while another tooltip of its group keeps the group active skips its
  // animations until it closes. A close by another tooltip, or because the trigger left, skips the
  // animation of the leave.
  const delayed = shallowRef(false);
  watch(
    () => root.open,
    (open) => {
      if (!open) delayed.value = root.reason === 'none';
    },
    { flush: 'sync' },
  );
  useGroupMember(root, injectGroup(), {
    opensInGroup: (inGroup) => (delayed.value = inGroup),
    closeForSibling() {
      if (root.open) {
        root.request(false, 'none' satisfies TooltipRootChangeEventReason, new Event('vase-ui'));
      } else if (root.leaving) {
        root.endLeaving();
      }
    },
  });

  const cursor = useCursorAnchor(root, () => props.trackCursorAxis);
  const hoverable = computed(
    () => !props.disableHoverablePopup && props.trackCursorAxis !== 'both',
  );

  const context: TooltipRootContext<Payload> = {
    root,
    layer,
    get disabled() {
      return props.disabled;
    },
    get hoverable() {
      return hoverable.value;
    },
    get trackCursorAxis() {
      return props.trackCursorAxis;
    },
    get instant() {
      return delayed.value ? 'delay' : (root.instant as TooltipInstant);
    },
    cursor,
    viewport: shallowRef(null),
  };
  family.provideRoot(context);

  return {
    root,
    /** Asks for a close with the reason `'imperative-action'`. */
    close() {
      root.request(
        false,
        'imperative-action' satisfies TooltipRootChangeEventReason,
        new Event('vase-ui'),
      );
    },
  };
}
