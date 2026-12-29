import type { Ref } from 'vue';
import { useButton } from '../common/button';
import { useAsTag } from '../common/element';
import type { CollapsiblePart } from './part';

/** The behavior of `Collapsible.Trigger` and `Accordion.Trigger`. */
export function useCollapsibleTrigger(
  part: CollapsiblePart,
  options: {
    element: Readonly<Ref<Element | null>>;
    /** Disabled by the trigger itself. */
    disabled: () => boolean;
    as: () => unknown;
  },
) {
  const button = useButton({
    element: options.element,
    disabled: () => options.disabled() || part.disabled,
    tag: useAsTag(options.as, 'button'),
    type: 'button',
  });

  const expanded = () => (part.open ? 'true' : 'false');
  const controls = () => (part.open ? part.panelId : undefined);
  function onClick(event: MouseEvent) {
    if (button.stopWhileDisabled(event)) return;
    part.request(!part.open, 'trigger-press', event);
  }

  return {
    /** By the trigger, by its root or item, or by a disabled fieldset around a native button. */
    disabled: button.disabled,
    expanded,
    controls,
    onClick,
    stopWhileDisabled: button.stopWhileDisabled,
    /** The attributes of the `<button>` in the template, for `as` and the `element` slot. */
    ownProps: () =>
      button.mergeAttributes({
        'aria-expanded': expanded(),
        'aria-controls': controls(),
        onClick,
      }),
  };
}
