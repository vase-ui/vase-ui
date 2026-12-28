import { computed, mergeProps, onScopeDispose, useId, watch, type Ref } from 'vue';
import { useButton } from '../common/button';
import { givenId } from '../common/id';
import { platform } from '../common/platform';
import { listItemAttributes, useListItem } from '../list/list';
import { dispatchClickWithModifiers } from '../common/dispatchClickWithModifiers';
import { useFilteredItem } from './filter';
import { injectMenu, registerMenuItem, type MenuContext } from './root';

/**
 * An item of a menu: a button with its role, an item of the list of the menu, and an item that
 * the filter can hide. A link item is a native link with no button rule.
 */
export function useMenuItem(options: {
  part: string;
  element: Readonly<Ref<HTMLElement | null>>;
  id: () => string | undefined;
  label: () => string | undefined;
  /** Disabled by the part. */
  disabled: () => boolean;
  /** The tag of the element before the mount, from `useAsTag`. */
  tag: () => string | undefined;
  role: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';
  link?: boolean;
  /** The menu whose list has the item: the parent of a submenu trigger. */
  menu?: MenuContext;
  /** The item shows while this is `true`, whatever the query. */
  keep?: () => boolean;
}) {
  const menu = options.menu ?? injectMenu(options.part);
  const generatedId = useId();
  const id = computed(() => givenId(options.id()) ?? generatedId);
  const disabled = computed(() => !options.link && (options.disabled() || menu.disabled));
  const button = options.link
    ? null
    : useButton({
        element: options.element,
        disabled: () => disabled.value,
        focusableWhenDisabled: () => true,
        type: 'button',
        tag: options.tag,
        // In a filterable menu, a key on an item that has the focus is a key of the input.
        keys: () => !menu.list.virtual,
      });
  const listItem = useListItem(menu.list, options.element, {
    label: options.label,
    disabled: () => disabled.value,
  });
  const text = () => {
    const label = options.label();
    if (label !== undefined) return label.trim();
    return options.element.value?.textContent?.trim() ?? '';
  };
  const filtered = useFilteredItem(menu, text, options.keep);
  onScopeDispose(filtered.remove);
  watch(
    options.element,
    (element, _, onCleanup) => {
      if (element) onCleanup(registerMenuItem(element, { disabled: () => disabled.value }));
    },
    { immediate: true },
  );

  // A link gives no click for Space (test/measurements/menu.test.ts).
  let spaceDown = false;
  function onKeydown(event: KeyboardEvent) {
    // While the user types a string, Space is a character of it, and the button rule then gives no
    // click.
    if (event.key === ' ' && menu.typeahead.typing) {
      menu.typeahead.onKeydown(event);
      return;
    }
    if (options.link && event.key === ' ' && !event.defaultPrevented && !menu.list.virtual) {
      event.preventDefault();
      spaceDown = true;
    }
  }
  function onKeyup(event: KeyboardEvent) {
    if (event.key !== ' ' || !spaceDown) return;
    spaceDown = false;
    if (!event.defaultPrevented) dispatchClickWithModifiers(event.currentTarget as Element, event);
  }

  const { highlighted } = listItem;

  return {
    menu,
    listItem,
    /** `null` for a link. */
    button,
    role: options.role,
    id,
    disabled,
    highlighted,
    matches: filtered.matches,
    shown: filtered.shown,
    onMousedown: button
      ? (event: MouseEvent) => {
          if (!button.stopWhileDisabled(event)) menu.list.onMousedown(event);
        }
      : listItem.onMousedown,
    onKeydown,
    onKeyup: options.link ? onKeyup : undefined,
  };
}

/** The attributes that the template of each item binds one by one, then those of the part (`own`). */
export function menuItemAttributes(
  item: ReturnType<typeof useMenuItem>,
  own: Record<string, unknown>,
): Record<string, unknown> {
  const base = {
    ...listItemAttributes(item.menu.list, item.listItem),
    role: item.role,
    id: item.id.value,
    'aria-selected': ariaSelected(item.menu, item.highlighted.value),
    hidden: item.shown.value ? undefined : true,
    onKeydown: item.onKeydown,
    onKeyup: item.onKeyup,
  };
  const merged = mergeProps(base, own);
  return item.button ? item.button.mergeAttributes(merged) : merged;
}

/**
 * `aria-selected` is invalid on a menu item, but VoiceOver in Safari needs it to read the item of
 * `aria-activedescendant` at an arrow key. Only WebKit with the focus in the input gets it.
 */
export function ariaSelected(menu: MenuContext, highlighted: boolean) {
  return platform.engine.webkit && menu.filter?.inputFocused && highlighted ? 'true' : undefined;
}
