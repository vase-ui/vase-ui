import { computed, shallowRef, type ShallowRef } from 'vue';
import { createError } from '../common/createError';
import { popupFamily } from '../popup/family';
import { usePopupFocus } from '../popup/focus';
import { isInPopup, type Layer } from '../popup/layer';
import { useModalLayer } from '../popup/modal';
import { PopupHandle, pressPopupInstant, usePopupRoot, type PopupRoot } from '../popup/root';
import { useFullWidth } from '../popup/placement';
import type { ViewportSizes } from '../popup/viewport';
import type {
  PopoverRootChangeEventDetails,
  PopoverRootChangeEventReason,
  PopoverRootProps,
} from './types';

/** Opens and closes a popover from code, and connects triggers outside the root to it. */
export class PopoverHandle<Payload = unknown> extends PopupHandle<Payload> {}

/** Makes a handle. `new Popover.Handle()` makes the same object. */
export function createHandle<Payload = unknown>() {
  return new PopoverHandle<Payload>();
}

/** What `Popover.Root` gives to its parts. The properties are reactive. */
export interface PopoverRootContext<Payload = unknown> {
  readonly root: PopupRoot<Payload>;
  readonly layer: Layer;
  readonly modal: boolean | 'trap-focus';
  /** A hover opened the popover, and no press kept it open. */
  readonly hoverOpen: boolean;
  readonly focus: ReturnType<typeof usePopupFocus>;
  /** The element is in the popup or in a popup above it. */
  inside(element: Element): boolean;
  /** Adds a `Popover.Close`. The focus stays in a modal popover only with one. */
  addClose(): () => void;
  /** The positioner element, while it is mounted. */
  positioner: ShallowRef<HTMLElement | null>;
  /**
   * The positioner has a place. A positioner that stays mounted after a close keeps it until its
   * next place.
   */
  placed: ShallowRef<boolean>;
  viewport: ShallowRef<ViewportSizes | null>;
}

const family = /* @__PURE__ */ popupFamily<PopoverRootContext>('Popover', {
  root: (part) => createError(42, part),
  trigger: () => createError(43),
  portal: (part) => createError(45, part),
  positioner: (part) => createError(44, part),
});
export const { providePortal, injectPortal, providePositioner, injectPositioner } = family;
export const { injectRoot: injectPopoverRoot, useTriggerRoot } = family;

export function usePopoverRoot<Payload>(
  props: Required<Pick<PopoverRootProps<Payload>, 'defaultOpen' | 'defaultTriggerId' | 'modal'>> &
    PopoverRootProps<Payload>,
  emit: {
    (event: 'openChange', open: boolean, details: PopoverRootChangeEventDetails): void;
    (event: 'update:open', open: boolean): void;
    (event: 'update:triggerId', id: string | null): void;
  },
) {
  const root = usePopupRoot<Payload>({
    name: 'Popover',
    open: () => props.open,
    defaultOpen: props.defaultOpen,
    triggerId: () => props.triggerId,
    defaultTriggerId: props.defaultTriggerId,
    handle: () => props.handle,
    emitChange: (open, details) =>
      emit('openChange', open, details as PopoverRootChangeEventDetails),
    emitOpen: (open) => emit('update:open', open),
    emitTriggerId: (id) => emit('update:triggerId', id),
    instantOf: (open, reason, interaction) =>
      reason === 'focus-out' ? 'focus' : pressPopupInstant(open, reason, interaction),
  });

  const closes = shallowRef(0);
  const positioner = shallowRef<HTMLElement | null>(null);
  const placed = shallowRef(false);
  const fullWidth = useFullWidth(positioner, placed);

  const hoverOpen = computed(() => root.reason === 'trigger-hover');
  // A touch screen reader needs a way out of a popup that keeps the focus.
  const trap = computed(() => props.modal !== false && closes.value > 0 && !hoverOpen.value);
  const layer = useModalLayer(root, () => {
    const modal = props.modal === true && !hoverOpen.value && !!positioner.value;
    return {
      escape: true,
      outsidePress: true,
      // A popover that a hover opened keeps the order of the page for the focus.
      focusOut: !hoverOpen.value,
      pressStart: props.modal === 'trap-focus' && trap.value,
      block: modal,
      hide: trap.value ? (props.modal === true ? 'inert' : 'aria-hidden') : false,
      trap: trap.value,
      lockScroll: modal && (root.interaction !== 'touch' || fullWidth.value),
      triggerInUse: true,
    };
  });

  const focus = usePopupFocus(root, layer, {
    takesFocus: () => !hoverOpen.value,
    placed: () => placed.value,
    initialFocus: () => root.popupFocus?.initialFocus,
    finalFocus: () => root.popupFocus?.finalFocus,
    lostFocus: () => root.popup,
  });

  const context: PopoverRootContext<Payload> = {
    root,
    layer,
    get modal() {
      return props.modal;
    },
    get hoverOpen() {
      return hoverOpen.value;
    },
    focus,
    inside: (element) => isInPopup(layer, element),
    addClose() {
      closes.value += 1;
      return () => (closes.value -= 1);
    },
    positioner,
    placed,
    viewport: shallowRef(null),
  };
  family.provideRoot(context);

  return {
    root,
    /** Asks for a close with the reason `'imperative-action'`. */
    close() {
      root.request(
        false,
        'imperative-action' satisfies PopoverRootChangeEventReason,
        new Event('vase-ui'),
      );
    },
  };
}
