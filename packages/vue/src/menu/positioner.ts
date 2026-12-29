import { computed, reactive, toRefs, type Ref } from 'vue';
import {
  usePositioner,
  usePlacement,
  type CollisionAvoidance,
  type PlacementProps,
} from '../popup/placement';
import { sizeVariables } from '../popup/viewport';
import { injectMenu, injectPortal, providePositioner } from './root';
import type { MenuPositionerState } from './types';

const DROPDOWN: CollisionAvoidance = { fallbackAxisSide: 'none' };
const SUBMENU: CollisionAvoidance = { fallbackAxisSide: 'end' };

/**
 * Places a menu. A prop with no value takes the default of the place of the menu: a submenu opens
 * at the inline end of its trigger, and a context menu at the pointer.
 */
export function useMenuPositioner(
  props: PlacementProps &
    Required<
      Pick<
        PlacementProps,
        'collisionBoundary' | 'collisionPadding' | 'sticky' | 'disableAnchorTracking'
      >
    >,
  element: Readonly<Ref<HTMLElement | null>>,
) {
  const context = injectMenu('Positioner');
  injectPortal('Positioner');
  const kind = () => context.kind;
  const verticalBar = () => context.menubar?.orientation === 'vertical';
  const align = () => props.align ?? (kind() === 'menu' ? 'center' : 'start');
  // A context menu with no side opens at the pointer, a little over it.
  const atPointer = () => kind() === 'context' && !props.side && align() !== 'center';
  const placementProps = reactive({
    ...toRefs(props),
    side: computed(
      () =>
        props.side ??
        (kind() === 'submenu' || (kind() === 'menubar' && verticalBar()) ? 'inline-end' : 'bottom'),
    ),
    align: computed(align),
    sideOffset: computed(() => props.sideOffset ?? (atPointer() ? -5 : 0)),
    alignOffset: computed(() => props.alignOffset ?? (atPointer() ? 2 : 0)),
    collisionAvoidance: computed(
      () => props.collisionAvoidance ?? (kind() === 'submenu' ? SUBMENU : DROPDOWN),
    ),
    arrowPadding: computed(() => props.arrowPadding ?? (kind() === 'context' ? 0 : 5)),
    positionMethod: computed(() =>
      kind() === 'context' ? 'fixed' : (props.positionMethod ?? 'absolute'),
    ),
  });
  const placement = usePlacement(context.root, placementProps, {
    positioner: element,
    anchor: () => (kind() === 'context' ? context.anchor : undefined),
    insets: () => !!context.viewport.value,
    lazyFlip: () => (context.filter ? 'placement' : false),
    measuring: () => !!context.filter && !!context.viewport.value?.measuring,
    shiftInLayoutViewport: kind() === 'context',
    shiftAcross: () => kind() === 'context' && props.collisionAvoidance?.side !== 'flip',
  });
  usePositioner(context, element, placement.placed);
  providePositioner(placement);

  const state = computed<MenuPositionerState>(() => ({
    open: context.root.open,
    side: placement.side.value,
    align: placement.align.value,
    anchorHidden: placement.anchorHidden.value,
    nested: kind() === 'submenu',
    instant: context.root.instant,
  }));

  function style() {
    return [placement.style.value, sizeVariables('positioner', context.viewport.value?.positioner)];
  }

  return {
    state,
    style,
    /** The attributes of the positioner in the template, for `as` and the `element` slot. */
    ownProps: () => ({
      style: style(),
      'data-side': state.value.side,
      'data-align': state.value.align,
      'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
      'data-nested': state.value.nested ? '' : undefined,
      'data-instant': state.value.instant,
    }),
  };
}
