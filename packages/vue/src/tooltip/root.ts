import { computed, shallowRef, watch, type ShallowRef } from 'vue';
import { createError } from '../common/createError';
import type { EmitOf } from '../common/emit';
import { popupFamily } from '../popup/family';
import { useLayer, type Layer } from '../popup/layer';
import {
  hoverPopupInstant,
  PopupHandle,
  useCloseWhenTriggerLeaves,
  usePopupRoot,
  type PopupRoot,
} from '../popup/root';
import type { ViewportSizes } from '../popup/viewport';
import { useCursorAnchor } from './cursor';
import { injectGroup, useGroupMember } from './group';
import type {
  TooltipRootChangeEventDetails,
  TooltipRootChangeEventReason,
  TooltipRootEmits,
  TooltipRootProps,
} from './types';

/**
 * Why a style should skip its animation: `'delay'` (the tooltip opened while another tooltip of its
 * group was open or in the `timeout` after its close, or it closed because another tooltip of the
 * group opened or its active trigger left the DOM), `'focus'` (the focus opened the tooltip),
 * `'dismiss'` (Escape, a back gesture or a press on the trigger closed it).
 */
export type TooltipInstant = 'delay' | 'focus' | 'dismiss' | undefined;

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

export function useTooltipRoot<Payload>(
  props: Required<
    Pick<
      TooltipRootProps<Payload>,
      'defaultOpen' | 'defaultTriggerId' | 'disabled' | 'disableHoverablePopup' | 'trackCursorAxis'
    >
  > &
    TooltipRootProps<Payload>,
  emit: EmitOf<TooltipRootEmits>,
) {
  const root: PopupRoot<Payload> = usePopupRoot<Payload>({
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
        // A kept tooltip stays in the document and shows the rest of its leave.
        delayed.value = true;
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
    close: root.close,
  };
}
