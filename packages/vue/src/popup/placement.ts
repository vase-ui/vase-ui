import {
  clamp,
  evaluate,
  getAlignment,
  getAlignmentAxis,
  getAxisLength,
  getPaddingObject,
  getSide,
  getSideAxis,
  type Rect,
} from '@floating-ui/utils';
import {
  autoUpdate,
  flip,
  limitShift,
  offset,
  platform,
  shift,
  size,
  useFloating,
  type ElementRects,
  type Middleware,
  type MiddlewareState,
  type Padding,
  type Placement,
  type Side as PhysicalSide,
  type VirtualElement,
} from '@floating-ui/vue';

import { computed, nextTick, shallowRef, watch, type CSSProperties, type Ref } from 'vue';
import { getAnimations } from '../common/getAnimations';
import { mergeCleanups } from '../common/mergeCleanups';
import { ownerWindow } from '../common/owner';
import type { PopupRoot } from './root';

export type Side = 'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start';
export type Align = 'start' | 'center' | 'end';
export type { VirtualElement };

export type OffsetFunction = (data: {
  side: Side;
  align: Align;
  anchor: { width: number; height: number };
  positioner: { width: number; height: number };
}) => number;

/** An element, or a template ref of a part, which has `element`. */
type ElementSource = Element | { readonly element: Element | null } | null | undefined;

export type Anchor = ElementSource | VirtualElement;

export type Boundary = 'clipping-ancestors' | Element | Element[] | Rect;

export interface CollisionAvoidance {
  /**
   * The side axis: `'flip'` places the popup on the other side when it has no room, `'shift'`
   * keeps the side and moves the popup into the boundary, `'none'` does nothing.
   */
  side?: 'flip' | 'shift' | 'none' | undefined;
  /**
   * The align axis: `'flip'` swaps `start` and `end` when the popup has no room, `'shift'` keeps
   * the alignment and moves the popup into the boundary, `'none'` does nothing.
   */
  align?: 'flip' | 'shift' | 'none' | undefined;
  /**
   * With no room on both sides of the preferred axis, the popup can go to a side of the other
   * axis: the logical `'start'` or `'end'` first, or `'none'`.
   */
  fallbackAxisSide?: 'start' | 'end' | 'none' | undefined;
}

export interface PlacementProps {
  /**
   * The side of the anchor for the popup. It can change to avoid a collision. `inline-start` and
   * `inline-end` follow the CSS `direction` of the positioner: give the positioner `dir` when the
   * target of its portal has another direction.
   * @default 'bottom'
   */
  side?: Side | undefined;
  /**
   * The alignment of the popup on the side.
   * @default 'center'
   */
  align?: Align | undefined;
  /**
   * The distance from the anchor in pixels, or a function that gives it.
   * @default 0
   */
  sideOffset?: number | OffsetFunction | undefined;
  /**
   * The offset on the align axis in pixels, or a function that gives it.
   * @default 0
   */
  alignOffset?: number | OffsetFunction | undefined;
  /**
   * The element to place the popup against: an element, a virtual element, a template ref of a
   * part, or a function that gives one. With no value, the active trigger.
   */
  anchor?: Anchor | (() => Anchor) | undefined;
  /** How the popup avoids the edge of the boundary. */
  collisionAvoidance?: CollisionAvoidance | undefined;
  /**
   * The area that holds the popup: an element, elements, or a rectangle.
   * @default 'clipping-ancestors'
   */
  collisionBoundary?: Boundary | undefined;
  /**
   * The space between the popup and the edge of the boundary, in pixels.
   * @default 5
   */
  collisionPadding?: Padding | undefined;
  /**
   * The popup stays in the view after its anchor scrolls out of it.
   * @default false
   */
  sticky?: boolean | undefined;
  /**
   * The smallest space between the arrow and an inner edge of its nearest positioned ancestor, in
   * pixels.
   * @default 5
   */
  arrowPadding?: number | undefined;
  /**
   * The CSS `position` of the positioner.
   * @default 'absolute'
   */
  positionMethod?: 'absolute' | 'fixed' | undefined;
  /**
   * The popup does not follow a move of its anchor.
   * @default false
   */
  disableAnchorTracking?: boolean | undefined;
}

/** The placement props of a popup that keeps its side while it is open. */
export interface KeptSidePlacementProps extends PlacementProps {
  /**
   * The side of the anchor for the popup. It can change to avoid a collision. An open popup keeps
   * its side while it fits there. `inline-start` and `inline-end` follow the CSS `direction` of the
   * positioner: give the positioner `dir` when the target of its portal has another direction.
   * @default 'bottom'
   */
  side?: Side | undefined;
  /**
   * How the popup avoids the edge of the boundary. An open popup that has no room moves to a side
   * where it fits, and stays there while it fits. A new value of `side`, `align`, `anchor` or
   * `collisionAvoidance`, and a move to another trigger, choose the side again.
   */
  collisionAvoidance?: CollisionAvoidance | undefined;
}

type CssSize = { width: string; height: string };

function isVirtualElement(value: object): value is VirtualElement {
  return !('nodeType' in value) && 'getBoundingClientRect' in value;
}

function elementOf(value: ElementSource): Element | null {
  if (!value) return null;
  return 'nodeType' in value ? value : value.element;
}

function resolveAnchor(anchor: PlacementProps['anchor']): Element | VirtualElement | null {
  const value = typeof anchor === 'function' ? anchor() : anchor;
  if (!value) return null;
  return isVirtualElement(value) ? value : elementOf(value);
}

/** The logical side for a placed physical side, when the prop has a logical side. */
function logicalSide(prop: Side, placed: PhysicalSide, rtl: boolean): Side {
  if (prop !== 'inline-start' && prop !== 'inline-end') return placed;
  if (placed === 'left') return rtl ? 'inline-end' : 'inline-start';
  if (placed === 'right') return rtl ? 'inline-start' : 'inline-end';
  return placed;
}

function physicalSide(side: Side, rtl: boolean): PhysicalSide {
  if (side === 'inline-start') return rtl ? 'right' : 'left';
  if (side === 'inline-end') return rtl ? 'left' : 'right';
  return side;
}

export function usePositioner<PopupSide extends string>(
  context: {
    positioner: Ref<HTMLElement | null>;
    placed: Ref<boolean>;
    side?: Ref<PopupSide | null>;
  },
  element: Readonly<Ref<HTMLElement | null>>,
  placed: Readonly<Ref<boolean>>,
  side?: Readonly<Ref<PopupSide>>,
) {
  watch(
    element,
    (positioner, _, onCleanup) => {
      if (!positioner) return;
      context.positioner.value = positioner;
      onCleanup(() => {
        if (context.positioner.value !== positioner) return;
        context.positioner.value = null;
        context.placed.value = false;
        if (context.side) context.side.value = null;
      });
    },
    { flush: 'post' },
  );
  watch(
    [element, placed, () => side?.value],
    ([positioner, ready, current]) => {
      if (!positioner || context.positioner.value !== positioner) return;
      context.placed.value = ready;
      if (context.side) context.side.value = current ?? null;
    },
    { flush: 'post' },
  );
}

/**
 * Places the positioner at its anchor with Floating UI: the side, the alignment, the collision,
 * the available size, the arrow and the transform origin. It follows the anchor while the popup
 * is open, except with `disableAnchorTracking` and while the caller gives the place.
 */
export function usePlacement(
  /**
   * The open state, the active trigger and the popup element. A placement with no popup root gives
   * them as values.
   */
  root: Pick<PopupRoot, 'open' | 'activeTrigger' | 'removedTrigger' | 'popup'>,
  props: Required<Omit<PlacementProps, 'anchor' | 'collisionAvoidance'>> &
    Pick<PlacementProps, 'anchor' | 'collisionAvoidance'>,
  options: {
    positioner: Readonly<Ref<HTMLElement | null>>;
    /** Places the positioner with insets from the edge that faces the anchor. */
    insets: () => boolean;
    /** The anchor while the `anchor` prop gives no element. With none, the active trigger. */
    anchor?: () => VirtualElement | undefined;
    /** A middleware that runs first, before `flip()`: it can reset the rectangle of the anchor. */
    inline?: Middleware;
    /** The shift keeps the popup in the layout viewport, so a pinch zoom does not move it. */
    shiftInLayoutViewport?: boolean;
    /**
     * The popup keeps its side while it fits there, so a list that filters its items does not flip
     * at each change. `'placement'` also keeps the alignment. An open, another anchor and a new
     * `side`, `align` or `collisionAvoidance` choose the side again, as CSS does for a fallback
     * (https://drafts.csswg.org/css-anchor-position-1/#statefulness).
     */
    lazyFlip?: () => boolean | 'placement';
    /**
     * A viewport measures the content of another trigger. The place at that trigger waits for the
     * new size, because a popup with `lazyFlip` keeps the side that it chooses there.
     */
    measuring?: () => boolean;
    /** The popup moves across the side axis into the layout viewport. */
    shiftAcross?: () => boolean;
    /**
     * A place that the caller gives in the place of Floating UI, which then gives only the
     * variables. `null`: the caller has no place yet, and the positioner stays hidden. When the
     * caller gives its place back, the positioner stays hidden until the next place of Floating UI.
     */
    place?: () => CSSProperties | null | undefined;
  },
) {
  const rtl = shallowRef(false);
  const arrowElement = shallowRef<HTMLElement | null>(null);
  // An unset variable makes a rule such as `max-height: min(20rem, var(--available-height))`
  // invalid in the first placement. The popup then has no cap, and `flip()` reads its full height
  // (test/measurements/popup.test.ts).
  const available = shallowRef<CssSize>({ width: '100vw', height: '100vh' });
  const anchorSize = shallowRef<CssSize>();
  let sizesFrame = 0;
  let sizesInFrame: { available: CssSize; anchor: CssSize } | undefined;
  const writeSizesInNextFrame = () => {
    if (sizesFrame) return;
    sizesFrame = requestAnimationFrame(() => {
      sizesFrame = 0;
      if (!sizesInFrame) return;
      available.value = sizesInFrame.available;
      anchorSize.value = sizesInFrame.anchor;
      sizesInFrame = undefined;
    });
  };

  const reference = shallowRef<Element | VirtualElement | null>(null);
  watch(
    [
      () => root.open,
      () => root.removedTrigger ?? root.activeTrigger,
      () => resolveAnchor(props.anchor) ?? options.anchor?.(),
      options.positioner,
      () => options.measuring?.(),
    ],
    ([open, trigger, anchor, , measuring]) => {
      if (open && measuring) return;
      const element = options.positioner.value;
      if (element) rtl.value = ownerWindow(element).getComputedStyle(element).direction === 'rtl';
      // The popup stays at its place while it leaves.
      reference.value = open ? (anchor ?? trigger) : null;
    },
    { flush: 'post', immediate: true },
  );

  const padding = computed(() => {
    const value = props.collisionPadding;
    return typeof value === 'number'
      ? { top: value, right: value, bottom: value, left: value }
      : { top: 0, right: 0, bottom: 0, left: 0, ...value };
  });
  const boundary = computed<'clippingAncestors' | Element | Element[] | Rect>(() =>
    props.collisionBoundary === 'clipping-ancestors'
      ? 'clippingAncestors'
      : props.collisionBoundary,
  );
  const sideMode = computed(() => props.collisionAvoidance?.side ?? 'flip');
  const alignMode = computed(() => props.collisionAvoidance?.align ?? 'flip');
  const fallbackAxisSide = computed(() => props.collisionAvoidance?.fallbackAxisSide ?? 'end');
  // The rectangles that the last place read.
  let placedRects = '';
  // The numbers of the last place that started and of the last one that ended, in the order of the
  // starts. Two places can run at the same time, and the one that started first can end last.
  let started = 0;
  let ended = 0;
  // The placement that a popup with `lazyFlip` keeps.
  const kept = shallowRef<Placement>();
  const { lazyFlip } = options;
  if (lazyFlip) {
    watch(
      [
        () => root.open,
        reference,
        () => props.side,
        () => props.align,
        sideMode,
        alignMode,
        fallbackAxisSide,
      ],
      ([open, anchor], [, previous]) => {
        // The popup stays at its place while it leaves, and when its trigger leaves the DOM.
        const isRemoval = anchor !== previous && anchor === root.removedTrigger;
        if (open && !isRemoval) kept.value = undefined;
      },
    );
  }
  const placement = computed<Placement>(() => {
    const keptPlacement = kept.value;
    if (keptPlacement && lazyFlip?.() === 'placement') return keptPlacement;
    const side = keptPlacement ? getSide(keptPlacement) : physicalSide(props.side, rtl.value);
    return props.align === 'center' ? side : `${side}-${props.align}`;
  });

  const readOffset = (value: number | OffsetFunction, state: MiddlewareState) =>
    typeof value === 'function'
      ? value({
          side: logicalSide(props.side, getSide(state.placement), rtl.value),
          align: getAlignment(state.placement) ?? 'center',
          anchor: { width: state.rects.reference.width, height: state.rects.reference.height },
          positioner: { width: state.rects.floating.width, height: state.rects.floating.height },
        })
      : value;

  const middleware = computed<Middleware[]>(() => {
    const common = { boundary: boundary.value, padding: padding.value };
    const shiftsSide = sideMode.value === 'shift';
    const shiftsAcross = props.sticky || shiftsSide || !!options.shiftAcross?.();
    const shifting =
      alignMode.value === 'none' && !shiftsSide
        ? null
        : shift({
            ...common,
            // The layout viewport as the root boundary stops the popup from moving during a pinch
            // zoom.
            ...((options.shiftInLayoutViewport || options.shiftAcross?.()) && {
              rootBoundary: 'layoutViewport' as const,
            }),
            mainAxis: alignMode.value !== 'none',
            crossAxis: shiftsAcross,
            limiter:
              props.sticky || options.shiftAcross?.()
                ? undefined
                : limitShift((state) => {
                    const arrow = arrowElement.value;
                    if (!arrow) return {};
                    const vertical = getSideAxis(getSide(state.placement)) === 'y';
                    const room = vertical
                      ? padding.value.left + padding.value.right
                      : padding.value.top + padding.value.bottom;
                    const size =
                      (vertical ? arrow.offsetWidth : arrow.offsetHeight) *
                      relativeZoom(arrow, state.elements.floating);
                    return { offset: size / 2 + room / 2 };
                  }),
          });
    // With 1 px more on the placement side, `flip()` detects overflow at the height limit.
    // On other sides, that pixel causes extra passes when `shift()` holds the popup at an edge.
    // If `shift()` can move the popup across the side axis, `size()` gives it the full space
    // inside the boundary. After `size()` sets the limit for the fallback placement, omit the
    // pixel so `flip()` accepts an exact fit. The WeakSet needs one `middlewareData` object
    // for each `computePosition()` call, as in `@floating-ui/core` 1.8.
    const padsSide = !(shifting && shiftsAcross);
    const sizedFallbacks = new WeakSet<MiddlewareState['middlewareData']>();
    const flipping =
      sideMode.value === 'none'
        ? null
        : flip((state) => {
            const side = getSide(state.placement);
            return {
              ...common,
              padding:
                padsSide && !sizedFallbacks.has(state.middlewareData)
                  ? { ...common.padding, [side]: common.padding[side] + 1 }
                  : common.padding,
              mainAxis: sideMode.value === 'flip',
              crossAxis: alignMode.value === 'flip' ? 'alignment' : false,
              fallbackAxisSideDirection: fallbackAxisSide.value,
            };
          });
    // https://floating-ui.com/docs/flip#combining-with-shift
    const collision =
      shiftsSide || alignMode.value === 'shift' || props.align === 'center'
        ? [shifting, flipping]
        : [flipping, shifting];
    return [
      {
        name: 'placeNumber',
        // A reset of the place runs the middleware again.
        fn: ({ middlewareData, rects }) =>
          middlewareData.placeNumber
            ? {}
            : {
                data: {
                  value: (started += 1),
                  reference: rects.reference,
                  isPlacedByCaller: isPlacedByCaller(),
                },
              },
      },
      ...(options.inline ? [options.inline] : []),
      offset((state) => {
        const along = readOffset(props.alignOffset, state);
        return {
          mainAxis: readOffset(props.sideOffset, state),
          crossAxis: along,
          alignmentAxis: along,
        };
      }),
      ...collision.filter((item): item is Middleware => !!item),
      size({
        ...common,
        apply(state) {
          const { elements, availableWidth, availableHeight, rects, middlewareData } = state;
          if (padsSide && middlewareData.flip?.overflows) {
            const { placement, initialPlacement } = state;
            const sameAxis = getSideAxis(placement) === getSideAxis(initialPlacement);
            // Keep the index. Clear the scores on the initial axis so `bestFit` cannot use
            // the old size to select a side.
            if (sameAxis) middlewareData.flip.overflows = [];
            const lastSide =
              fallbackAxisSide.value === 'none'
                ? getSide(placement) !== getSide(initialPlacement)
                : !sameAxis;
            if (lastSide) sizedFallbacks.add(middlewareData);
          }
          // The width of the anchor in device pixels, so that a popup with this width covers the
          // same pixels (test/measurements/popup.test.ts).
          const ratio = ownerWindow(elements.floating).devicePixelRatio || 1;
          const { x, y, width, height } = rects.reference;
          const snap = (start: number, length: number) =>
            (toDevicePixels(start + length, ratio) - toDevicePixels(start, ratio)) / ratio;
          const sizes = {
            available: { width: `${availableWidth}px`, height: `${availableHeight}px` },
            anchor: { width: `${snap(x, width)}px`, height: `${snap(y, height)}px` },
          };
          if (nextPlaceIsFirst.value) isPlacing = true;
          if (sizesFrame) {
            sizesInFrame = sizes;
            return;
          }
          available.value = sizes.available;
          anchorSize.value = sizes.anchor;
        },
      }),
      arrow(() => ({
        element: arrowElement.value,
        padding: props.arrowPadding,
      })),
      transformOrigin(() => ({
        arrow: arrowElement.value,
        popup: root.popup,
        sideOffset: (state: MiddlewareState) => readOffset(props.sideOffset, state),
        shiftsCrossAxis: props.sticky || shiftsSide,
      })),
      hide,
      edges(options.insets),
      {
        name: 'lastPlace',
        fn({ rects, placement: lastPlacement, middlewareData }) {
          const { value: number, reference } = middlewareData.placeNumber as {
            value: number;
            reference: Rect;
          };
          // `inline` replaces the rectangle of the anchor with one that a notice does not measure.
          placedRects = rectsKey(options.inline ? { ...rects, reference } : rects);
          if (!lazyFlip?.()) return {};
          // Only the last start gives the placement to keep: two places that each keep their own
          // side start each other with no end.
          if (number === started) kept.value = lastPlacement;
          // Floating UI shows the place that ends last.
          if (number < ended) floating.update();
          else ended = number;
          return {};
        },
      },
    ];
  });

  const isPlacedByCaller = () => options.place?.() !== undefined;
  const positioner = shallowRef<HTMLElement | null>(null);
  /** Places the popup now and at each resize of the window. With `tracks`, it follows the anchor. */
  const follow = (
    anchor: Element | VirtualElement,
    element: HTMLElement,
    update: () => void,
    tracks: boolean,
  ) => {
    // The popup stays at its place while its anchor is out of the document: after the trigger
    // left the DOM, and before an app in a detached element joins the document. A trigger that
    // leaves in the update of the open gives each place until the popup shows.
    const givesPlace = () =>
      anchor === root.removedTrigger
        ? nextPlaceIsFirst.value || !placed.value
        : !('isConnected' in anchor) || anchor.isConnected;
    const place = () => {
      if (givesPlace()) update();
    };
    const stopMoves = autoUpdate(anchor, element, place, {
      ancestorScroll: tracks,
      elementResize: false,
      layoutShift: tracks,
    });
    // jsdom has no `ResizeObserver`.
    if (!tracks || typeof ResizeObserver === 'undefined') return stopMoves;
    // A notice places the popup only when a rectangle that a place reads changed. The notice of
    // the open comes in the frame after it, with the rectangles of the first place. A lock of the
    // page after the first place can make `<body>` the containing block of the positioner, and
    // the rectangle of the anchor in it then changes.
    // A place can resize the positioner, and its offset parent through a scrollbar. Such a resize
    // in the delivery of a notice is a resize loop error. So the place of a notice stops the
    // observation of both until the next frame, as `autoUpdate` does for a notice of the anchor
    // (test/measurements/popup.test.ts, "a ResizeObserver callback that changes the size of its
    // target"). A place in the next frame shows a popup on the top side over its trigger for one
    // frame when its content grows (placement.test.ts, "stays at its distance from the trigger").
    let observeFrame = 0;
    let offsetParent: Element | Window | undefined;
    let observed: Element[] = [element];
    // The new observation gives a notice, also with no resize (test/measurements/popup.test.ts,
    // "an element that a ResizeObserver observes again").
    const observeInNextFrame = () => {
      cancelAnimationFrame(observeFrame);
      observeFrame = requestAnimationFrame(() => {
        for (const target of observed) {
          resizeObserver.unobserve(target);
          resizeObserver.observe(target);
        }
      });
    };
    // The place counts from the offset parent. A move of that parent, or a new offset parent, can
    // move the positioner in the window with no resize. The notice in the next frame then checks
    // the rectangles, after the places that a scroll and a move of the anchor give. The window
    // does not move, so a positioner that stays in it needs no check.
    const onPositionerMove = () => {
      const parent = platform.getOffsetParent(element);
      if (parent !== offsetParent || parent !== ownerWindow(element)) observeInNextFrame();
    };
    let stopPositionerMoves = () => {};
    let isStopped = false;
    const placeIfChanged = async () => {
      if (!givesPlace()) return;
      const parent = await platform.getOffsetParent(element);
      const rects = await platform.getElementRects({
        reference: anchor,
        floating: element,
        strategy: props.positionMethod,
      });
      // A virtual anchor can close the popup when it gives its rectangle.
      if (isStopped) return;
      const isChanged = rectsKey(rects) !== placedRects;
      if (!isChanged && parent === offsetParent) return;
      for (const target of observed) resizeObserver.unobserve(target);
      offsetParent = parent;
      observed = 'nodeType' in parent ? [element, parent] : [element];
      observeInNextFrame();
      stopPositionerMoves();
      stopPositionerMoves = autoUpdate(element, null, onPositionerMove, {
        ancestorScroll: false,
        ancestorResize: false,
        elementResize: false,
      });
      if (isChanged) place();
    };
    // In one frame, the browser delivers the notices in steps. After a step, it delivers only the
    // notices of elements deeper than the shallowest element of that step. It logs a loop error
    // for the others. A notice with no entry of the positioner or of its offset parent holds only
    // the anchor, which can be deeper than the content of the popup. The size variables of a
    // place can resize an element of that content that another observer watches. So until the
    // next frame, a place keeps its size variables, and that frame writes them
    // (test/measurements/popup.test.ts, "a ResizeObserver callback that resizes an element that
    // another observer watches"). The position stays in the frame of the notice.
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries.some(({ target }) => target.contains(element))) writeSizesInNextFrame();
      void placeIfChanged();
    });
    const anchorElement = 'nodeType' in anchor ? anchor : anchor.contextElement;
    if (anchorElement) resizeObserver.observe(anchorElement);
    resizeObserver.observe(element);
    return mergeCleanups(stopMoves, () => {
      isStopped = true;
      stopPositionerMoves();
      cancelAnimationFrame(observeFrame);
      resizeObserver.disconnect();
    });
  };

  const floating = useFloating(reference, positioner, {
    placement,
    strategy: () => props.positionMethod,
    middleware,
    whileElementsMounted: (anchor, element, update) => {
      let isStop = false;
      // `follow` places the popup when it starts. After the caller gives its place back, the popup
      // can have another size, because its styles can follow `data-side`. So the place comes after
      // the update of the DOM.
      return watch(
        [isPlacedByCaller, () => !isPlacedByCaller() && !props.disableAnchorTracking],
        ([isGiven, tracks], [wasGiven], onCleanup) => {
          // A popup that stops to follow its anchor stays at its place.
          isStop = isGiven === wasGiven && !tracks;
          onCleanup(
            follow(
              anchor,
              element,
              () => {
                if (!isStop) update();
              },
              tracks,
            ),
          );
          isStop = false;
        },
        { immediate: true, flush: 'post' },
      );
    },
  });

  // The middleware reads these values only when it places the popup, so a change places an open
  // popup again.
  watch(
    [arrowElement, () => props.sideOffset, () => props.alignOffset, () => props.arrowPadding],
    () => {
      if (root.open) floating.update();
    },
  );

  // The first frame after an open shows the popup at its place (test/measurements/popup.test.ts),
  // so only the first placement hides the popup: the server HTML and the first render have no place.
  const placed = computed(() => {
    const given = options.place?.();
    if (given !== undefined) return given !== null;
    // A place that started while the caller gave its own has the size of the popup at that place.
    return (
      floating.isPositioned.value && !floating.middlewareData.value.placeNumber?.isPlacedByCaller
    );
  });
  // Before the first place, the positioner stays at `position: fixed; left: 0; top: 0` with
  // `opacity: 0` and `pointer-events: none`, so a `focus()` at the mount of the content lands and
  // does not scroll the page (test/measurements/popup.test.ts), and a closed kept popup does not
  // intercept the pointer. `nextTick` waits until the flush finishes (including the popup show and
  // content mount updates), then switches to `positionMethod` in the same tick that gives the
  // element to Floating UI: Vue flushes that style before Floating UI reads the offset parent
  // after `isRTL()`, so a positioned container and a content-sized popup place on the first frame.
  const measuring = shallowRef(false);
  watch(
    [() => root.open, options.positioner],
    ([open, element]) => {
      if (!element) {
        measuring.value = false;
        positioner.value = null;
        return;
      }
      if (!open || positioner.value === element) return;
      const start = () => {
        if (!root.open || options.positioner.value !== element) return;
        measuring.value = true;
        positioner.value = element;
      };
      if (placed.value) start();
      else void nextTick(start);
    },
    { flush: 'post', immediate: true },
  );
  // Floating UI reads the layout before it gives a place. So at the first place of an open, the
  // browser has a style of the positioner at `0 0` or at its place of the last open, and of the
  // popup on the first side. The place then starts CSS transitions from these styles, such as of
  // `left`, `opacity`, a `max-height` of `--available-height` and an `enter-from` class of the side
  // (test/measurements/popup.test.ts, "the first place of an open"). An open shows the popup at its
  // place, and a read of its size gives the final size. So these transitions end at each update
  // from the size variables of the first place to the one that shows the popup. A place that the
  // caller gives can show the popup some updates later, as the item alignment of Select does. A
  // later place of the open, such as at another trigger, keeps its transitions.
  const nextPlaceIsFirst = shallowRef(true);
  let isPlacing = false;
  watch(
    () => root.open,
    (open) => {
      if (!open) return;
      nextPlaceIsFirst.value = true;
      isPlacing = false;
    },
    { flush: 'sync' },
  );
  // Floating UI sets `middlewareData` at each place.
  watch(
    floating.middlewareData,
    () => {
      if (options.positioner.value) nextPlaceIsFirst.value = false;
    },
    { flush: 'sync' },
  );
  const placedSide = computed(() => getSide(floating.placement.value));
  const side = computed(() => logicalSide(props.side, placedSide.value, rtl.value));
  const align = computed<Align>(() => getAlignment(floating.placement.value) ?? 'center');
  if (lazyFlip) {
    // At a new side, `usePopupEdge` moves the popup of a viewport in its positioner, and the
    // transform origin reads that place.
    watch(
      placedSide,
      () => {
        if (lazyFlip() && options.insets()) floating.update();
      },
      { flush: 'post' },
    );
  }
  const anchorHidden = computed(() => !!floating.middlewareData.value.hide?.referenceHidden);

  const style = computed<CSSProperties>(() => {
    const given = options.place?.();
    let place: CSSProperties = floating.floatingStyles.value;
    if (given !== undefined) {
      place = given === null ? { position: 'fixed', left: '0', top: '0' } : { position: 'fixed' };
    } else if (!placed.value && !measuring.value) {
      place = { position: 'fixed', left: '0', top: '0' };
    } else if (floating.middlewareData.value.edges?.hasInsets) {
      // `100%` is the exact size of the containing block. `clientWidth` rounds the size of a window,
      // and a pinch zoom changes the size of the visual viewport.
      const x = `${floating.x.value}px`;
      const y = `${floating.y.value}px`;
      place = {
        position: floating.strategy.value,
        ...(placedSide.value === 'left' ? { right: `calc(100% - ${x})` } : { left: x }),
        ...(placedSide.value === 'top' ? { bottom: `calc(100% - ${y})` } : { top: y }),
      };
    }
    return {
      ...place,
      '--available-width': available.value.width,
      '--available-height': available.value.height,
      '--anchor-width': anchorSize.value?.width,
      '--anchor-height': anchorSize.value?.height,
      '--transform-origin': floating.middlewareData.value.transformOrigin?.value as
        string | undefined,
      opacity: placed.value ? undefined : 0,
      pointerEvents: placed.value ? undefined : 'none',
      ...given,
    };
  });
  // Select sets up the `place` that the style reads after this call. The positioner has an element
  // only after `setup`, so this reads the style only then.
  const elementStyle = () => options.positioner.value && style.value;
  let ongoing = new Set<Animation>();
  const isInContent = (animation: Animation) => {
    const target = targetOf(animation);
    return (
      target !== options.positioner.value &&
      target !== root.popup &&
      !arrowElement.value?.contains(target)
    );
  };
  // The content can start a transition for a reason of its own, such as in the item that a key
  // highlights, also in the update that renders the style. So the element gets the style before that
  // update, and what starts then comes from the style. A transition that runs before the write goes
  // on, such as the enter of a popup that loses `hidden`. Where its end uses the size of the popup,
  // the write replaces it: the new one goes on in the content, but not in the popup, whose size
  // Floating UI and Select read.
  watch(elementStyle, (current, last) => {
    const element = options.positioner.value;
    if (!isPlacing || !element || !current || !last) return;
    const running = getAnimations(element, { subtree: true });
    writeStyle(element, current, last);
    const goesOn = (animation: Animation) =>
      isInContent(animation) && running.some((before) => isSameTransition(before, animation));
    ongoing = new Set([...running, ...getAnimations(element, { subtree: true }).filter(goesOn)]);
    endTransitions(element, ongoing);
  });
  // The update renders the side of the popup and of the arrow.
  watch(
    elementStyle,
    (current) => {
      const element = options.positioner.value;
      if (!isPlacing || !element || !current) return;
      const inContent = getAnimations(element, { subtree: true }).filter(isInContent);
      endTransitions(element, new Set([...ongoing, ...inContent]));
      if (!nextPlaceIsFirst.value && current.opacity !== 0) isPlacing = false;
    },
    { flush: 'post' },
  );

  const arrowStyle = computed<CSSProperties>(() => {
    const data = floating.middlewareData.value.arrow;
    return {
      position: 'absolute',
      top: data?.y == null ? undefined : `${data.y}px`,
      left: data?.x == null ? undefined : `${data.x}px`,
    };
  });
  const arrowUncentered = computed(() => {
    const data = floating.middlewareData.value.arrow;
    return !!data && data.centerOffset !== 0;
  });

  return {
    style,
    side,
    /** The side with the text direction applied: `top`, `bottom`, `left` or `right`. */
    physicalSide: placedSide,
    align,
    anchorHidden,
    placed,
    /**
     * Floating UI gave the first place of the last open, with its variables. A positioner that
     * stays mounted after a close keeps the variables of that open until the first place of the
     * next one.
     */
    anchored: computed(() => !nextPlaceIsFirst.value),
    arrow: {
      style: arrowStyle,
      uncentered: arrowUncentered,
      /**
       * Gives the element of an arrow to the placement. The cleanup takes it back, unless a newer
       * arrow came: a replacement arrow can mount before the old one leaves.
       */
      addElement(element: HTMLElement) {
        arrowElement.value = element;
        return () => {
          if (arrowElement.value === element) arrowElement.value = null;
        };
      },
    },
  };
}

/**
 * In Chromium and WebKit, a change of an inherited property, such as `visibility`, starts a
 * transition only where the value changes. The end of that transition starts the transitions of the
 * descendants (test/measurements/popup.test.ts, "a change of an inherited property").
 */
function endTransitions(element: Element, kept: Set<Animation>) {
  for (;;) {
    const started = getAnimations(element, { subtree: true }).filter(
      (animation) => animation instanceof CSSTransition && !kept.has(animation),
    );
    if (started.length === 0) return;
    for (const animation of started) animation.cancel();
  }
}

const targetOf = (animation: Animation) => (animation.effect as KeyframeEffect).target;

const isSameTransition = (a: Animation, b: Animation) =>
  targetOf(a) === targetOf(b) &&
  (a as CSSTransition).transitionProperty === (b as CSSTransition).transitionProperty;

/** Writes a style of the positioner over the last one, except a variable that the developer sets. */
function writeStyle(element: HTMLElement, style: CSSProperties, last: CSSProperties) {
  for (const name of Object.keys({ ...last, ...style }) as 'left'[]) {
    const value = String(style[name] ?? '');
    if (!name.startsWith('--')) element.style[name] = value;
    else if (element.style.getPropertyValue(name) === (last[name] ?? '')) {
      element.style.setProperty(name, value);
    }
  }
}

/**
 * The rectangle of the anchor in the offset parent and the size of the positioner, as one value.
 * The rectangle comes from two rectangles in the window, and their rounding errors differ at each
 * scroll. So the value has steps of 1/64 px.
 */
function rectsKey({ reference, floating }: ElementRects) {
  return [
    reference.x,
    reference.y,
    reference.width,
    reference.height,
    floating.width,
    floating.height,
  ]
    .map((length) => Math.round(length * 64))
    .join();
}

interface ArrowOptions {
  element: HTMLElement | null;
  padding: number;
}

interface ArrowData {
  x?: number;
  y?: number;
  centerOffset: number;
  alignmentOffset?: number;
  /**
   * The center of the arrow on the align axis, from the border edge of the floating element, in
   * its pixels. With no arrow, the center of the anchor.
   */
  center: number;
}

/**
 * The size of a pixel of `element` in pixels of `ancestor`: the product of the CSS `zoom` of
 * `element` and of its ancestors in `ancestor`.
 */
export function relativeZoom(element: Element, ancestor: Element) {
  const win = ownerWindow(ancestor);
  let zoom = 1;
  for (let node: Element | null = element; node && node !== ancestor; node = node.parentElement) {
    // jsdom computes no `zoom`.
    zoom *= Number.parseFloat(win.getComputedStyle(node).zoom) || 1;
  }
  return zoom;
}

/**
 * The distance of the border edge of `element` from the border edge of the floating element on an
 * axis, in pixels of the floating element. An offset is in pixels of its own element
 * (test/measurements/popup.test.ts). The offsets ignore transforms.
 */
function offsetIn(element: HTMLElement, floating: HTMLElement, x: boolean) {
  let distance = 0;
  for (let node: HTMLElement | null = element; node && node !== floating;) {
    const parent = node.offsetParent as HTMLElement | null;
    distance += (x ? node.offsetLeft : node.offsetTop) * relativeZoom(node, floating);
    if (parent)
      distance += (x ? parent.clientLeft : parent.clientTop) * relativeZoom(parent, floating);
    node = parent;
  }
  return distance;
}

/**
 * The padding box of the nearest positioned ancestor of the arrow on an axis, in pixels of the
 * floating element: the distance of its start from the border edge of the floating element, its
 * length, and the size of its pixel. That ancestor is the popup when it has a `position`, else the
 * floating element. A transform also makes a static popup the containing block of the arrow, but
 * the transform of an enter animation ends (test/measurements/popup.test.ts), so the place skips a
 * static popup.
 */
function arrowContainingBlock(arrow: HTMLElement | null, floating: HTMLElement, axis: 'x' | 'y') {
  const x = axis === 'x';
  const win = ownerWindow(floating);
  let block = (arrow?.offsetParent ?? floating) as HTMLElement | null;
  while (block && block !== floating && win.getComputedStyle(block).position === 'static') {
    block = block.offsetParent as HTMLElement | null;
  }
  block ??= floating;
  const zoom = relativeZoom(block, floating);
  return {
    start: offsetIn(block, floating, x) + (x ? block.clientLeft : block.clientTop) * zoom,
    length: (x ? block.clientWidth : block.clientHeight) * zoom,
    zoom,
  };
}

/**
 * The `arrow()` of Floating UI. The place of the arrow is in the padding box of its nearest
 * positioned ancestor, so the borders and the place of that box in the floating element do not
 * move the arrow off the center. The place and `padding` are in pixels of that box, and a CSS
 * `zoom` in the floating element scales them. With no arrow, it gives the center of the anchor to
 * the transform origin.
 * @see https://floating-ui.com/docs/arrow
 */
function arrow(options: (state: MiddlewareState) => ArrowOptions): Middleware {
  return {
    name: 'arrow',
    async fn(state) {
      const { x, y, placement, rects, platform, elements, middlewareData } = state;
      const { element, padding } = evaluate(options, state);
      const axis = getAlignmentAxis(placement);
      const length = getAxisLength(axis);
      const coords = { x, y };
      const box = arrowContainingBlock(element, elements.floating, axis);
      const paddingObject = getPaddingObject(element ? padding * box.zoom : 0);
      const arrowZoom = element ? relativeZoom(element, elements.floating) : 1;
      const dimensions = element ? await platform.getDimensions(element) : { width: 0, height: 0 };
      const arrowLength = dimensions[length] * arrowZoom;
      const minProp = axis === 'y' ? 'top' : 'left';
      const maxProp = axis === 'y' ? 'bottom' : 'right';
      const clientSize = box.length || rects.floating[length];
      // A large padding would move the arrow off the center.
      const largest = clientSize / 2 - arrowLength / 2 - 1;
      const min = Math.min(paddingObject[minProp], largest);
      const maxPadding = Math.min(paddingObject[maxProp], largest);
      const max = clientSize - arrowLength - maxPadding;
      const referenceCenter =
        rects.reference[axis] + rects.reference[length] / 2 - coords[axis] - box.start;
      const center = referenceCenter - arrowLength / 2;
      const place = clamp(min, center, max);
      // On a small anchor, the arrow of an aligned popup can point at nothing. The popup then moves
      // one time, and `shift()` still acts.
      const moves =
        !!element &&
        !middlewareData.arrow &&
        getAlignment(placement) != null &&
        center !== place &&
        rects.reference[length] / 2 - (center < min ? min : maxPadding) - arrowLength / 2 < 0;
      const alignmentOffset = moves ? (center < min ? center - min : center - max) : 0;
      const data: ArrowData = {
        // The `left` or the `top` of the arrow, in its own pixels.
        [axis]: place / arrowZoom,
        centerOffset: center - place - alignmentOffset,
        ...(moves && { alignmentOffset }),
        center: box.start + place + arrowLength / 2,
      };
      return { [axis]: coords[axis] + alignmentOffset, data, reset: moves };
    },
  };
}

/**
 * The `--transform-origin` of the popup, in the pixels and from the border edge of the popup: the
 * center of the arrow, or the aligned edge of a popup with no arrow, on the align axis; the edge of
 * the anchor that faces the popup on the side axis.
 */
function transformOrigin(
  options: () => {
    arrow: HTMLElement | null;
    popup: HTMLElement | null;
    sideOffset: (state: MiddlewareState) => number;
    shiftsCrossAxis: boolean;
  },
): Middleware {
  return {
    name: 'transformOrigin',
    fn(state) {
      const { elements, middlewareData: data, placement, platform, rects, y } = state;
      const { arrow: arrowElement, popup: popupElement, sideOffset, shiftsCrossAxis } = options();
      const floating = elements.floating;
      const popup = popupElement ?? floating;
      const zoom = relativeZoom(popup, floating);
      const side = getSide(placement);
      const align = getAlignment(placement);
      const vertical = getSideAxis(side) === 'y';
      const gap = sideOffset(state);
      // The start of the popup in the floating element, on the align axis and on the side axis.
      const crossStart = offsetIn(popup, floating, vertical);
      const alongStart = offsetIn(popup, floating, !vertical);
      let cross: string;
      // An aligned popup with no arrow grows from its aligned edge, until a shift of more than
      // 1 px breaks the alignment.
      if (
        !arrowElement &&
        align &&
        Math.abs(vertical ? data.shift?.x || 0 : data.shift?.y || 0) <= 1
      ) {
        cross =
          (align === 'start') === (vertical && platform.isRTL?.(floating) === true) ? '100%' : '0%';
      } else {
        const center = (data.arrow as ArrowData | undefined)?.center ?? 0;
        cross = `${(center - crossStart) / zoom}px`;
      }
      let along: string;
      if (side === 'top' || side === 'left') {
        // The space between the end edges of the popup and of the floating element.
        const end =
          (vertical ? floating.offsetHeight : floating.offsetWidth) -
          alongStart -
          (vertical ? popup.offsetHeight : popup.offsetWidth) * zoom;
        along = `calc(100% + ${(end + gap) / zoom}px)`;
      } else along = `${-(alongStart + gap) / zoom}px`;
      // A popup that a shift moved over its anchor grows from the center of the anchor.
      if (shiftsCrossAxis && vertical && Math.abs(data.shift?.y || 0) > gap) {
        along = `${(rects.reference.y + rects.reference.height / 2 - y - alongStart) / zoom}px`;
      }
      return { data: { value: vertical ? `${cross} ${along}` : `${along} ${cross}` } };
    },
  };
}

// A popup that covers the view leaves no room for a swipe outside, so a touch open locks the page.
const FULL_WIDTH_TOLERANCE = 20;

/** The placed positioner is as wide as the view, within 20 px. */
export function useFullWidth(
  positioner: Readonly<Ref<HTMLElement | null>>,
  placed: Readonly<Ref<boolean>>,
) {
  const fullWidth = shallowRef(false);
  watch(placed, (isPlaced) => {
    const element = positioner.value;
    fullWidth.value =
      isPlaced &&
      !!element &&
      element.offsetWidth >=
        element.ownerDocument.documentElement.clientWidth - FULL_WIDTH_TOLERANCE;
  });
  return fullWidth;
}

/**
 * The `referenceHidden` strategy of `hide()` of Floating UI. An anchor with `display: none` has a
 * rectangle of zeros, and it is hidden too.
 */
export const hide: Middleware = {
  name: 'hide',
  async fn(state) {
    const { width, height, x, y } = state.rects.reference;
    const overflow = await state.platform.detectOverflow(state, { elementContext: 'reference' });
    const clipped =
      overflow.top - height >= 0 ||
      overflow.right - width >= 0 ||
      overflow.bottom - height >= 0 ||
      overflow.left - width >= 0;
    return {
      data: { referenceHidden: clipped || (width === 0 && height === 0 && x === 0 && y === 0) },
    };
  },
};

/**
 * Rounds a length to a number of device pixels. The rectangle of an anchor has a rounding error that
 * differs at each scroll. Half of 1/64 px, the smallest step of a layout, is more than that error.
 * With it, a length in the middle of two device pixels goes to the same one at each place.
 */
function toDevicePixels(length: number, ratio: number) {
  return Math.round(length * ratio + 1 / 128);
}

/**
 * Rounds the place to device pixels. While `hasInsets` gives `true`, the place is the one of the
 * edges of the positioner that face the anchor, so a popup that changes its size grows away from
 * its anchor. The middleware reads `hasInsets` when it places, because a popup part mounts its
 * content, such as a viewport, after the call that starts the first place.
 */
const edges = (hasInsets: () => boolean): Middleware => ({
  name: 'edges',
  fn({ x, y, rects, elements, placement }) {
    const ratio = ownerWindow(elements.floating).devicePixelRatio || 1;
    const data = { hasInsets: hasInsets() };
    const side = data.hasInsets && getSide(placement);
    return {
      x: toDevicePixels(side === 'left' ? x + rects.floating.width : x, ratio) / ratio,
      y: toDevicePixels(side === 'top' ? y + rects.floating.height : y, ratio) / ratio,
      data,
    };
  },
});
