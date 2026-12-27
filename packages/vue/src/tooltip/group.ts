import { inject, onMounted, onScopeDispose, provide, watch, type InjectionKey } from 'vue';
import { Timeout, useTimeout } from '../common/useTimeout';
import type { PopupRoot } from '../popup/root';

/** A tooltip of a group. */
export interface GroupMember {
  /** The group that the tooltip joined last. */
  group: TooltipGroup | null;
  /** Closes the tooltip, or ends its leave, because another tooltip of its group opened. */
  readonly closeForSibling: () => void;
}

/** The tooltips under one `Tooltip.Provider`, or the tooltips under no provider. */
export interface TooltipGroup {
  /** The group has a `Tooltip.Provider`. */
  readonly provider: boolean;
  delay(): number | undefined;
  closeDelay(): number | undefined;
  timeout(): number;
  /** The tooltip that keeps the group active: it is open, or the timer of its close runs. */
  current: GroupMember | null;
  readonly timer: Timeout;
}

// The tooltips with no provider share one group. A tooltip joins a group only after its mount, so a
// server render writes nothing to it.
const noProvider: TooltipGroup = {
  provider: false,
  delay: () => undefined,
  closeDelay: () => undefined,
  timeout: () => 0,
  current: null,
  timer: Timeout.create(),
};

const groupKey: InjectionKey<TooltipGroup> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'tooltip group' : undefined,
);

/** The group of each trigger element, from the place of the trigger in the tree. */
const triggerGroups = new WeakMap<Element, TooltipGroup>();

export function provideGroup(props: {
  readonly delay?: number | undefined;
  readonly closeDelay?: number | undefined;
  readonly timeout: number;
}) {
  const group: TooltipGroup = {
    provider: true,
    delay: () => props.delay,
    closeDelay: () => props.closeDelay,
    timeout: () => props.timeout,
    current: null,
    timer: useTimeout(),
  };
  provide(groupKey, group);
  // A new `timeout` after the last close applies from its change.
  watch(
    () => props.timeout,
    () => {
      if (group.timer.isStarted()) endAfterTimeout(group);
    },
  );
}

export function injectGroup() {
  return inject(groupKey, noProvider);
}

export function setTriggerGroup(element: Element, group: TooltipGroup) {
  triggerGroups.set(element, group);
}

/** The group is active: a tooltip of it is open, or the timer of its last close runs. */
export function isActive(group: TooltipGroup) {
  return group.current !== null;
}

function end(group: TooltipGroup) {
  group.timer.clear();
  group.current = null;
}

function endAfterTimeout(group: TooltipGroup) {
  const timeout = group.timeout();
  if (timeout > 0) group.timer.start(timeout, () => end(group));
  else end(group);
}

/**
 * Puts the tooltip of the root in the group of its active trigger while it is open. One tooltip of a
 * group is open at a time. `opensInGroup` gets `true` when the tooltip opens while another tooltip of
 * its group keeps the group active.
 */
export function useGroupMember(
  root: PopupRoot,
  fallback: TooltipGroup,
  member: {
    closeForSibling: () => void;
    opensInGroup: (inGroup: boolean) => void;
  },
) {
  const self: GroupMember = { group: null, closeForSibling: member.closeForSibling };

  function groupOfTrigger() {
    const trigger = root.activeTrigger;
    return (trigger && triggerGroups.get(trigger)) ?? fallback;
  }

  function join(group: TooltipGroup) {
    self.group = group;
    // The timer of a close of this tooltip would end the group while it is open again.
    group.timer.clear();
    const previous = group.current;
    group.current = self;
    const inGroup = previous !== null && previous !== self;
    member.opensInGroup(inGroup);
    // A tooltip that is now in another group keeps this group active until the timer ends.
    if (inGroup && previous.group === group) previous.closeForSibling();
  }

  function leave(group: TooltipGroup) {
    if (group.current !== self) return;
    // The next tooltip after one whose active trigger left the page waits for its delay.
    if (root.activeTrigger?.isConnected) endAfterTimeout(group);
    else end(group);
  }

  onMounted(() => {
    watch(
      () => (root.open ? groupOfTrigger() : null),
      (next, former) => {
        if (former) leave(former);
        if (next) join(next);
      },
      { immediate: true, flush: 'sync' },
    );
  });
  // A closed tooltip that unmounts leaves the timer of its group.
  onScopeDispose(() => {
    if (self.group?.current === self && root.open) end(self.group);
  });
}
