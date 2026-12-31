import {
  computed,
  inject,
  onScopeDispose,
  provide,
  shallowReactive,
  shallowRef,
  watch,
  type ShallowRef,
} from 'vue';
import { createError } from '../common/createError';
import { isRtl } from '../common/element';
import { useTimeout } from '../common/useTimeout';
import { useList, type List, type ListItem } from '../list/list';
import { useOpenEdge } from '../list/openEdge';
import { useTypeahead } from '../list/typeahead';
import { menubarKey, menubarOfTrigger, type MenubarForMenu } from '../menubar/menu';
import { popupFamily } from '../popup/family';
import { usePopupFocus } from '../popup/focus';
import { isInPopup, type Layer } from '../popup/layer';
import { useModalLayer } from '../popup/modal';
import { useFullWidth, type VirtualElement } from '../popup/placement';
import { usePopupPress } from '../popup/press';
import { PopupHandle, pressPopupInstant, usePopupRoot, type PopupRoot } from '../popup/root';
import type { ViewportSizes } from '../popup/viewport';
import { filterProviderKey, useMenuFilter, type MenuFilterRoot } from './filter';
import type { MenuRootChangeEventReason, MenuRootOrientation } from './types';

/** Opens and closes a menu from code, and connects triggers outside the root to it. */
export class MenuHandle<Payload = unknown> extends PopupHandle<Payload> {}

/** Makes a handle. `new Menu.Handle()` makes the same object. */
export function createHandle<Payload = unknown>() {
  return new MenuHandle<Payload>();
}

/**
 * The place of a menu: a menu with no parent, a submenu, a menu of a menubar, or a context menu.
 */
export type MenuKind = 'menu' | 'submenu' | 'menubar' | 'context';

/** What a menu gives to its parts and to its submenus. The properties are reactive. */
export interface MenuContext<Payload = unknown> {
  readonly root: PopupRoot<Payload>;
  readonly layer: Layer;
  readonly kind: MenuKind;
  readonly parent: MenuContext | null;
  /** The menu with no parent menu. */
  readonly rootMenu: MenuContext;
  readonly menubar: MenubarForMenu | null;
  readonly list: List;
  readonly typeahead: ReturnType<typeof useTypeahead>;
  readonly focus: ReturnType<typeof usePopupFocus>;
  readonly orientation: MenuRootOrientation;
  readonly disabled: boolean;
  /** A hover opened the menu, and no press kept it open. */
  readonly hoverOpen: boolean;
  /** The open submenu. */
  readonly openChild: MenuContext | null;
  /** The event of the last close that the menu accepted. The page that holds `open` can apply it later. */
  readonly closeEvent: Event | undefined;
  /**
   * The last submenu leaves in its `<Transition>`. The popup stays until it is gone, because Vue
   * removes the popup of a submenu with no leave when the popup around it leaves.
   */
  readonly childLeaving: boolean;
  readonly filter: MenuFilterRoot | null;
  /** The point of a context menu. */
  readonly anchor: VirtualElement | undefined;
  /** The hover of the trigger of a submenu. */
  hover: ShallowRef<{
    readonly inTriangle: boolean;
    readonly closeDelay: number;
    approaches(point: { x: number; y: number }): boolean;
  } | null>;
  positioner: ShallowRef<HTMLElement | null>;
  /**
   * The positioner has a place. A positioner that stays mounted after a close keeps it until its
   * next place.
   */
  placed: ShallowRef<boolean>;
  /** The element of `Menu.List`. */
  listElement: ShallowRef<HTMLElement | null>;
  /**
   * The ids of the mounted `Menu.List` and `Menu.Popup`. A trigger and an input name the list, else
   * the popup, in `aria-controls`, and follow a new `id` of the part.
   */
  ids: { list: string | undefined; popup: string | undefined };
  viewport: ShallowRef<ViewportSizes | null>;
  /** The element is in the popup or in a popup above it. */
  inside(element: Element): boolean;
  /** Opens the menu, and highlights its first or its last item after the open. */
  openWithKey(
    edge: 'first' | 'last',
    reason: MenuRootChangeEventReason,
    event: Event,
    trigger?: Element | null,
  ): void;
  /** A key in the popup, or on the active trigger. `true`: the menu used the key. */
  onKeydown(event: KeyboardEvent): boolean;
  /**
   * A key across the list: toward the end it opens the submenu of the highlighted item, and toward
   * the start it closes the submenu. An `input` with the focus keeps the keys that move its caret.
   * `true`: the menu used the key.
   */
  onCrossKey(event: KeyboardEvent, input?: HTMLInputElement): boolean;
  /** Asks the root menu for a close. */
  close(reason: MenuRootChangeEventReason, event: Event): void;
  /** The press that opened the menu, whose release acts by its place. */
  readonly press: ReturnType<typeof usePopupPress>;
  setAnchor(anchor: VirtualElement | undefined): void;
  /** Gives a key that the menu did not use to its parent menu, or to its menubar. */
  passUp(event: KeyboardEvent): boolean;
  setOpenChild(child: MenuContext | null): void;
  /**
   * Gives the highlight to the item under a pointer that rests in the triangle of a submenu, as a
   * move of the pointer on it does. The highlight of another item closes the submenu.
   */
  highlightUnder(target: Element): void;
}

const family = /* @__PURE__ */ popupFamily<MenuContext>('Menu', {
  root: (part) => createError(34, part),
  trigger: () => createError(35),
  portal: (part) => createError(36, part),
  positioner: (part) => createError(37, part),
});
export const { providePortal, injectPortal, providePositioner, injectPositioner } = family;
export const {
  injectRoot: injectMenu,
  injectRootIfAny: injectMenuIfAny,
  useTriggerRoot: useTriggerMenu,
} = family;

/** The items of each menu, by element: the drag reads them. */
const menuItems = new WeakMap<Element, { disabled(): boolean }>();
/** The submenu of each submenu trigger, by element. */
const submenus = new WeakMap<Element, MenuContext>();

export function registerMenuItem(element: Element, item: { disabled(): boolean }) {
  menuItems.set(element, item);
  return () => menuItems.delete(element);
}

export function registerSubmenuTrigger(element: Element, submenu: MenuContext) {
  submenus.set(element, submenu);
  return () => submenus.delete(element);
}

export function submenuOf(element: Element | null | undefined) {
  return element ? submenus.get(element) : undefined;
}

/** The submenu triggers of a menu. A press on one opens its submenu in place of the open one. */
function submenuTriggersOf(menu: MenuContext | null) {
  return (menu?.list.items({ hidden: true }) ?? [])
    .map((item) => item.element)
    .filter((element) => submenus.has(element));
}

interface MenuRootOptions {
  open?: boolean | undefined;
  defaultOpen: boolean;
  triggerId?: string | null | undefined;
  defaultTriggerId?: string | null | undefined;
  handle?: MenuHandle<any> | undefined;
  modal?: boolean | undefined;
  disabled: boolean;
  orientation: MenuRootOrientation;
  loopFocus: boolean;
  highlightItemOnHover: boolean;
  closeParentOnEsc?: boolean | undefined;
}

/** The `emit` of a root part. A submenu root has no `update:triggerId`. */
type MenuRootEmit = (...args: any[]) => void;

export function useMenuRoot<Payload>(
  props: MenuRootOptions,
  emit: MenuRootEmit,
  place: 'root' | 'submenu' | 'context',
) {
  const parent = place === 'submenu' ? injectMenu('SubmenuRoot') : null;
  const injectedBar = place === 'root' ? inject(menubarKey, null) : null;
  // Only the root directly in a `Menu.FilterProvider` filters its items.
  const provider = place === 'context' ? null : inject(filterProviderKey, null);
  provide(filterProviderKey, null);

  // The menubar of the trigger of the change. A root outside the bar knows the bar from the trigger
  // of its open, before that trigger is active.
  let changeBar: MenubarForMenu | null = null;
  // The open closes another menu of the menubar, or moves the menu to another trigger of the bar.
  let replacesSibling = false;
  // The event of the last accepted open, for the close of the menu that it replaces.
  let openEvent: Event | undefined;
  let closeEvent: Event | undefined;
  const root = usePopupRoot<Payload>({
    open: () => props.open,
    defaultOpen: props.defaultOpen,
    triggerId: () => props.triggerId,
    defaultTriggerId: props.defaultTriggerId ?? null,
    handle: () => props.handle,
    emitChange(open, details) {
      const event = details.event;
      emit('openChange', open, details);
      if (details.isCanceled) return;
      closeEvent = open ? undefined : event;
      if (!open && props.closeParentOnEsc && parent) details.allowPropagation();
      openEdge.drop();
      const trigger = open ? (details.trigger ?? null) : root.activeTrigger;
      changeBar = place === 'root' ? (injectedBar ?? menubarOfTrigger(trigger) ?? null) : null;
      if (!open) {
        // A menu closes its submenu first, so that the focus goes back from the inside out. An Escape
        // asks the submenu before its parent.
        const child = openChild.value;
        if (child?.closeEvent !== event) child?.root.request(false, details.reason, event);
        return;
      }
      const sibling = parent ? parent.openChild : (changeBar?.openMenu ?? null);
      replacesSibling = !!sibling && (sibling !== context || root.activeTrigger !== trigger);
      openEvent = event;
    },
    emitOpen: (open) => emit('update:open', open),
    emitTriggerId: (id) => {
      if (place === 'root') emit('update:triggerId', id);
    },
    instantOf(open, reason, interaction) {
      if (changeBar) {
        if (reason === 'sibling-open' || reason === 'list-navigation') return 'group';
        if (open && replacesSibling) return 'group';
      }
      return pressPopupInstant(open, reason, interaction);
    },
  });

  const openEdge = useOpenEdge(root);

  const menubar = computed<MenubarForMenu | null>(
    () => injectedBar ?? menubarOfTrigger(root.activeTrigger) ?? null,
  );
  const kind = computed<MenuKind>(() =>
    place === 'submenu'
      ? 'submenu'
      : place === 'context'
        ? 'context'
        : menubar.value
          ? 'menubar'
          : 'menu',
  );
  const disabled = computed(
    () => props.disabled || !!parent?.disabled || !!menubar.value?.disabled,
  );
  const openChild = shallowRef<MenuContext | null>(null);
  const lastChild = shallowRef<MenuContext | null>(null);
  const positioner = shallowRef<HTMLElement | null>(null);
  const placed = shallowRef(false);
  const listElement = shallowRef<HTMLElement | null>(null);
  const hover = shallowRef<MenuContext['hover']['value']>(null);
  // A context menu that opens with no press, as with `defaultOpen`, opens at the top left of the
  // view.
  const anchor = shallowRef<VirtualElement | undefined>(
    place === 'context' ? { getBoundingClientRect: () => new DOMRect() } : undefined,
  );
  const filter = provider ? useMenuFilter(provider) : null;

  const fullWidth = useFullWidth(positioner, placed);

  const hoverOpen = computed(() => root.reason === 'trigger-hover' && root.instant !== 'group');
  const layer = useModalLayer(root, () => {
    const current = kind.value;
    const modal =
      current === 'context' ||
      (current === 'menubar' ? !!menubar.value?.modal : current === 'menu' && !!props.modal);
    const blocks = modal && !hoverOpen.value && !!positioner.value;
    return {
      escape: !disabled.value,
      outsidePress: !disabled.value,
      pressStart: 'each-button',
      focusOut: current !== 'submenu',
      block: blocks,
      hide: current === 'context' ? 'aria-hidden' : false,
      lockScroll: blocks && (root.interaction !== 'touch' || fullWidth.value),
      triggerInUse: true,
      hole:
        current === 'context' ? null : current === 'menubar' ? menubar.value?.element : undefined,
      inside:
        current === 'menubar'
          ? menubar.value?.triggers
          : current === 'submenu'
            ? submenuTriggersOf(parent)
            : undefined,
    };
  });

  const focus = usePopupFocus(root, layer, {
    takesFocus: () => !hoverOpen.value,
    placed: () => placed.value,
    initialFocus: () => () => {
      const edge = openEdge.take()?.edge;
      if (filter?.input.value) {
        // A tap and a pen would raise the keyboard of the screen. A submenu takes the focus only
        // from a key or a mouse, and a root also from code.
        const interaction = root.interaction;
        if (
          edge ||
          interaction === 'mouse' ||
          interaction === 'keyboard' ||
          (interaction === '' && kind.value !== 'submenu')
        ) {
          filter.input.value.focus({ preventScroll: true });
        }
        if (edge) highlightEdge(edge);
        return false;
      }
      if (edge && highlightEdge(edge)) return false;
      if (kind.value === 'submenu') return false;
      return listElement.value ?? root.popup;
    },
    finalFocus: () => {
      if (root.popupFocus?.finalFocus !== undefined) return root.popupFocus.finalFocus;
      // The focus went to another menu, or to the place of the press.
      if (root.reason === 'sibling-open') return closedWithParent;
      if (kind.value === 'menubar' && root.reason === 'outside-press') return false;
      return parent?.filter?.input.value ?? undefined;
    },
    lostFocus: () => root.popup,
    closeBefore: true,
    // Shift+Tab out of a submenu of a filterable menu goes to its input, which has the focus there.
    beforeTarget: () => parent?.filter?.input.value,
    exit: () => context.rootMenu.root,
  });

  // A menu that closes with no event of the user closes its submenus with `sibling-open` too. Its own
  // rules then apply to the focus in them. A submenu closes before its parent, so `focus.ts` calls
  // this after the update.
  function closedWithParent() {
    for (let menu = parent; menu && !menu.root.open; menu = menu.parent) {
      if (menu.root.reason !== 'sibling-open') return true;
    }
    return false;
  }

  function highlightEdge(edge: 'first' | 'last') {
    const item = list.edge(edge);
    if (item) list.highlight(item, 'keyboard');
    return !!item;
  }

  const siblingTimer = useTimeout();
  const list = useList({
    orientation: () => props.orientation,
    loop: () => props.loopFocus,
    container: () => listElement.value ?? root.popup,
    owner: () => filter?.input.value ?? null,
    canLeave: () => !!filter && !filter.autoHighlight,
    hover: () => props.highlightItemOnHover && !openChild.value?.hover.value?.inTriangle,
    keepOnLeave: (item) => !!submenuOf(item.element)?.root.open || !!filter?.autoHighlight,
    onHighlight(item, reason, event) {
      filter?.noteHighlight(reason);
      emit('itemHighlighted', item?.element, {
        reason,
        event,
        label: item ? list.text(item) : undefined,
      });
      closeSiblingSubmenu(item, reason, event);
    },
  });
  const typeahead = useTypeahead(list);

  // A pointer on another item closes the open submenu after the close delay of its trigger, and a
  // pointer back on its trigger keeps it open.
  function closeSiblingSubmenu(item: ListItem | null, reason: string, event: Event | undefined) {
    const child = openChild.value;
    if (!child) return;
    if (item?.element === child.root.activeTrigger) {
      siblingTimer.clear();
      return;
    }
    if (reason !== 'pointer' || !item) return;
    siblingTimer.start(child.hover.value?.closeDelay ?? 0, () =>
      child.root.request(false, 'sibling-open', event ?? new Event('vase-ui')),
    );
  }

  function followOpen(open: boolean) {
    const ownCloseEvent = closeEvent;
    closeEvent = undefined;
    if (open) {
      // A parent and a menubar have one open menu, also after an open by the `open` prop.
      const sibling = parent ? parent.openChild : (menubar.value?.openMenu ?? null);
      if (sibling && sibling !== context) {
        sibling.root.request(false, 'sibling-open', openEvent ?? new Event('vase-ui'));
      }
      openEvent = undefined;
    } else {
      // A typed string ends at the close, so a Space of the next open is a press.
      typeahead.reset();
      if (list.highlighted) list.highlight(null, 'none');
      // A parent that closes with no event of the user closes its submenu.
      const child = openChild.value;
      if (!ownCloseEvent || child?.closeEvent !== ownCloseEvent) {
        child?.root.request(false, 'sibling-open', new Event('vase-ui'));
      }
    }
    if (parent) {
      if (open) parent.setOpenChild(context);
      else if (parent.openChild === context) parent.setOpenChild(null);
    }
    menubar.value?.setOpen(context, open);
  }
  watch(() => root.open, followOpen, { flush: 'sync' });
  // A handle can have triggers in a bar and outside it. The open menu belongs to the bar of its
  // active trigger.
  watch(
    menubar,
    (bar, previous) => {
      if (!root.open) return;
      previous?.setOpen(context, false);
      bar?.setOpen(context, true);
    },
    { flush: 'sync' },
  );
  // `root.open` stays `true` when the menu unmounts while it is open.
  onScopeDispose(() => menubar.value?.setOpen(context, false));

  const crossKeys = (element: Element | null) => {
    if (props.orientation === 'horizontal') return { end: 'ArrowDown', start: 'ArrowUp' };
    return element && isRtl(element)
      ? { end: 'ArrowLeft', start: 'ArrowRight' }
      : { end: 'ArrowRight', start: 'ArrowLeft' };
  };

  function onKeydown(event: KeyboardEvent): boolean {
    if (disabled.value) return false;
    if (typeahead.onKeydown(event) || list.onKeydown(event)) return true;
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return false;
    return onCrossKey(event) || passUp(event);
  }

  function onCrossKey(event: KeyboardEvent, input?: HTMLInputElement): boolean {
    const { end, start } = crossKeys(input ?? listElement.value ?? root.popup);
    if (event.key === end) {
      // Down does not move the caret along the text, so it opens a submenu from each place of it.
      const movesCaret =
        input && end !== 'ArrowDown' && input.selectionStart !== input.value.length;
      const submenu = submenuOf(list.highlighted?.element);
      if (movesCaret || !submenu || submenu.disabled) return false;
      event.preventDefault();
      submenu.openWithKey('first', 'list-navigation', event, list.highlighted?.element);
      return true;
    }
    if (event.key !== start || (input && input.selectionEnd !== 0)) return false;
    if (parent) {
      // The key of a horizontal parent also moves its highlight, as in a menubar. A filterable
      // parent keeps the highlight on the trigger at its start.
      const trigger = parent.list.highlighted;
      if (parent.orientation === 'horizontal' && parent.list.onKeydown(event)) {
        if (!parent.list.highlighted) parent.list.highlight(trigger, 'keyboard', event);
      }
      event.preventDefault();
      root.request(false, 'list-navigation', event);
      return true;
    }
    // The key toward the start on the trigger of the open submenu closes the submenu.
    const child = openChild.value;
    if (!child || child.root.activeTrigger !== list.highlighted?.element) return false;
    event.preventDefault();
    child.root.request(false, 'list-navigation', event);
    return true;
  }

  // A key that the menu did not use goes to the parent menu, or to the menubar.
  function passUp(event: KeyboardEvent): boolean {
    if (parent) {
      if (parent.orientation === 'horizontal' && parent.list.onKeydown(event)) {
        root.request(false, 'list-navigation', event);
        return true;
      }
      return parent.passUp(event);
    }
    return !!menubar.value?.onMenuKey(event, context);
  }

  const press = usePopupPress(root, {
    itemAt(path) {
      const item = path.find((element) => menuItems.has(element));
      return item &&
        isInPopup(layer, item) &&
        !submenus.has(item) &&
        !menuItems.get(item)?.disabled()
        ? (item as HTMLElement)
        : null;
    },
    disabledItemAt(path) {
      const item = path.find((element) => menuItems.has(element));
      return item && isInPopup(layer, item) && menuItems.get(item)?.disabled()
        ? (item as HTMLElement)
        : null;
    },
    // A release on the positioner, such as on its padding, is a release in the menu.
    inside: (element) => isInPopup(layer, element) || !!positioner.value?.contains(element),
    // The input of a filterable menu keeps the focus.
    get virtual() {
      return list.virtual;
    },
  });

  const context: MenuContext<Payload> = {
    root,
    layer,
    get kind() {
      return kind.value;
    },
    parent,
    get rootMenu() {
      return parent?.rootMenu ?? context;
    },
    get menubar() {
      return menubar.value;
    },
    list,
    typeahead,
    focus,
    get orientation() {
      return props.orientation;
    },
    get disabled() {
      return disabled.value;
    },
    get hoverOpen() {
      return hoverOpen.value;
    },
    get openChild() {
      return openChild.value;
    },
    get closeEvent() {
      return closeEvent;
    },
    get childLeaving() {
      const child = lastChild.value?.root;
      return !!child?.leaving && !child.keepMounted;
    },
    filter,
    get anchor() {
      return anchor.value;
    },
    hover,
    positioner,
    placed,
    listElement,
    ids: shallowReactive({ list: undefined, popup: undefined }),
    viewport: shallowRef(null),
    inside: (element) => isInPopup(layer, element),
    openWithKey(edge, reason, event, trigger) {
      const wasOpen = root.open;
      const wasHoverOpen = hoverOpen.value;
      if (root.request(true, reason, event, trigger).isCanceled) return;
      // A closed menu, or a hover-opened menu that takes focus after this request, highlights the
      // item at its first focus.
      if (!wasOpen || (wasHoverOpen && !hoverOpen.value)) {
        openEdge.set(edge, event);
        return;
      }
      // An open menu with no first focus highlights the item at once.
      if (reason !== 'trigger-press') {
        filter?.input.value?.focus({ preventScroll: true });
        highlightEdge(edge);
      }
    },
    onKeydown,
    onCrossKey,
    passUp,
    close(reason, event) {
      context.rootMenu.root.request(false, reason, event);
    },
    press,
    setAnchor(value) {
      anchor.value = value;
    },
    setOpenChild(child) {
      openChild.value = child;
      if (child) lastChild.value = child;
    },
    highlightUnder(target) {
      if (!props.highlightItemOnHover) return;
      const item = list.itemAround(target);
      if (item) list.highlight(item, 'pointer');
    },
  };
  family.provideRoot(context);
  filter?.connect(context);
  if (root.open) {
    followOpen(true);
    // The submenu shows with its parent.
    if (parent) root.setInstant(parent.root.instant);
  }

  return {
    root,
    context,
    close: root.close,
  };
}
