import {
  computed,
  inject,
  onMounted,
  onScopeDispose,
  onUnmounted,
  provide,
  shallowReactive,
  shallowRef,
  toRaw,
  triggerRef,
  watch,
  watchPostEffect,
  type InjectionKey,
  type Ref,
} from 'vue';
import { addEventListener } from '../common/addEventListener';
import { createError } from '../common/createError';
import { mergeCleanups } from '../common/mergeCleanups';
import { activeElement, closest, contains, parentElementOrShadowRoot } from '../common/shadowDom';
import { closedToasts, focusAs } from '../popup/focus';
import { shadowRootsOf, toastElements, toastPortalMoved } from '../popup/layer';
import type { PortalTarget } from '../popup/portal';
import { labelMutations } from './label';
import { nextToastId } from './manager';
import type {
  ToastManagerAddOptions,
  ToastManagerEvent,
  ToastManagerPromiseOptions,
  ToastManagerUpdateOptions,
  ToastObject,
  ToastProviderProps,
  UseToastManagerReturnValue,
} from './types';

// A Teleport can change the path a modal must keep without a change to the element ref.
export function useToastRegion(
  element: Readonly<Ref<HTMLElement | null>>,
  target?: Readonly<Ref<Element | ShadowRoot | null>>,
) {
  watchPostEffect((onCleanup) => {
    const region = element.value;
    if (!region || (target && !target.value)) return;
    toastElements.add(region);
    onCleanup(() => toastElements.delete(region));
  });
}

interface ToastPortal {
  to: PortalTarget;
  disabled: boolean;
  defer: boolean;
}

export const toastPortalKey: InjectionKey<() => ToastPortal | null> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'toast portal' : undefined,
);

/** What `Toast.Viewport` gives to its provider. */
export interface ToastViewportOfProvider {
  portal(): ToastPortal | null;
  readonly element: HTMLElement | null;
  /**
   * Moves the focus out of the viewport: to the origin of F6, else with `toEntry`, else to no
   * element. `byKey` shows the focus ring.
   */
  returnFocus(toEntry: () => boolean, byKey: boolean): void;
  restoreFocus(): void;
}

interface ToastRoot {
  readonly id: string;
  readonly element: HTMLElement | null;
  text(observer: MutationObserver, root: HTMLElement): string;
}

interface RenderedMessage {
  root: ToastRoot | null;
  text: string;
}

interface Announcement {
  id: string;
  text: string;
  high: boolean;
}

/** The interaction state that stops the timers. */
export interface ToastInteraction {
  hover?: boolean;
  focus?: boolean;
  windowFocused?: boolean;
  hidden?: boolean;
}

/** What `Toast.Provider` gives to its parts and to `useToastManager`. The properties are reactive. */
export interface ToastProviderForParts extends Omit<UseToastManagerReturnValue, 'toasts'> {
  /** The open toasts, the newest first. */
  readonly toasts: readonly ToastObject[];
  /** The pointer or the keyboard focus is in the viewport. */
  readonly expanded: boolean;
  /** The number of roots in their leave. */
  readonly leaving: number;
  /** The index of the toast in the list, and the heights of the toasts before it. */
  place(id: string): { readonly index: number; readonly offsetY: number };
  setHeight(id: string, height: number): void;
  addRoot(root: ToastRoot): () => void;
  /** The element of the mounted root of the open toast with the id. */
  rootElement(id: string): HTMLElement | null;
  /** Counts a root in its leave. The result ends it. */
  addLeaving(): () => void;
  /** Sets the viewport. The result removes it. */
  setViewport(viewport: ToastViewportOfProvider): () => void;
  setInteraction(state: ToastInteraction): void;
  dismissAnnouncement(id: string): void;
  /**
   * Moves the focus to the target of the toast with `initialFocus`, and records the element that had
   * it. A toast with a record moves no focus.
   */
  takeFocus(id: string, target: HTMLElement): void;
  /**
   * Moves a focus in a toast with `initialFocus` to its record, outside `leaving`. Gives `true` when
   * the focus moved.
   */
  returnFocusFromToasts(leaving: Element): boolean;
  /** Call it when the focus comes into the viewport from no element. */
  forgetEntry(): void;
}

interface Timer {
  delay: number;
  remaining: number;
  start: number;
  handle: ReturnType<typeof setTimeout> | undefined;
}

const providerKey: InjectionKey<ToastProviderForParts> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'toast provider' : undefined,
);

/** Holds the toasts of a provider and their timers. Call it in the `setup` of `Toast.Provider`. */
export function useToastProvider(
  props: Required<Pick<ToastProviderProps, 'timeout' | 'limit'>> & ToastProviderProps,
) {
  const list = shallowRef<readonly ToastObject[]>([]);
  // The methods read this copy, which Vue does not track, so that an effect that calls a method
  // does not run again at each change of the list.
  let current: readonly ToastObject[] = [];
  let { timeout, limit } = props;
  const hover = shallowRef(false);
  const focus = shallowRef(false);
  // The methods read this copy of `focus`, which Vue does not track.
  let focusIn = false;
  const leaving = shallowRef(0);
  let windowFocused = true;
  let hidden = false;
  let mounted = false;
  /**
   * The last input of the user was a key, not a press. `:focus-visible` does not tell the two apart:
   * in WebKit on macOS, a press on a button keeps the keyboard focus on the root
   * (test/measurements/toast.test.ts).
   */
  let lastInputIsKey = true;
  const viewport = shallowRef<ToastViewportOfProvider | null>(null);
  const roots = shallowReactive(new Set<ToastRoot>());
  const timers = new Map<string, Timer>();
  /**
   * For each toast with `initialFocus` that took the focus: the element that had the focus before,
   * then the record of the toast whose root held that element. An element outside the toasts that
   * gets the focus later comes first in each record. The key `''`, which is the id of no toast, has
   * the record for the toasts with no `initialFocus`.
   */
  const focusRecords = new Map<string, Element[]>([['', []]]);
  let running = false;
  // Map order preserves writes across toasts. An add also announces unchanged text.
  const pending = new Map<string, 'add' | ToastObject>();
  // Vue can insert several replacement nodes in reverse order. Mount each flush as one fragment.
  const batches = shallowReactive(new Map<number, Announcement[]>());
  let lastKey = 0;

  function dismiss(id: string) {
    for (const [key, rows] of toRaw(batches)) {
      if (!rows.some((row) => row.id === id)) continue;
      if (rows.length === 1) batches.delete(key);
      else
        batches.set(
          key,
          rows.filter((row) => row.id !== id),
        );
      break;
    }
  }

  // A part below that adds a toast in the same update gets the new values.
  watch(
    () => [props.timeout, props.limit] as const,
    ([nextTimeout, nextLimit]) => {
      timeout = nextTimeout;
      if (nextLimit === limit) return;
      limit = nextLimit;
      setList(current);
    },
  );

  function setList(next: readonly ToastObject[]) {
    current = next.map((toast, index) => {
      const limited = index >= limit;
      return toast.limited === limited ? toast : { ...toast, limited };
    });
    list.value = current;
    if (current.length === 0) setInteraction({ hover: false, focus: false });
  }

  function find(id: string) {
    return current.find((toast) => toast.id === id);
  }

  function syncTimers() {
    const run = mounted && !hover.value && !focus.value && windowFocused && !hidden;
    if (run === running) return;
    running = run;
    for (const [id, timer] of timers) {
      if (run) startTimer(id, timer);
      else stopTimer(timer);
    }
  }

  function startTimer(id: string, timer: Timer) {
    if (timer.remaining <= 0) timer.remaining = timer.delay;
    timer.start = Date.now();
    timer.handle = setTimeout(() => {
      timers.delete(id);
      close(id, false);
    }, timer.remaining);
  }

  function stopTimer(timer: Timer) {
    if (timer.handle === undefined) return;
    clearTimeout(timer.handle);
    timer.handle = undefined;
    timer.remaining = Math.max(timer.remaining - (Date.now() - timer.start), 0);
  }

  function clearTimer(id: string) {
    const timer = timers.get(id);
    if (timer?.handle !== undefined) clearTimeout(timer.handle);
    timers.delete(id);
  }

  function setTimer(toast: ToastObject) {
    clearTimer(toast.id);
    const delay = toast.timeout ?? timeout;
    if (toast.type === 'loading' || !(delay > 0)) return;
    const timer: Timer = { delay, remaining: delay, start: 0, handle: undefined };
    timers.set(toast.id, timer);
    if (running) startTimer(toast.id, timer);
  }

  function add(options: ToastManagerAddOptions): string {
    const id = options.id || nextToastId();
    if (find(id)) {
      write(id, options, true);
      return id;
    }
    // As with `initialFocus`, one element from before the show counts.
    if (!current.length) focusRecords.set('', focusRecords.get('')?.slice(0, 1) ?? []);
    const toast: ToastObject = { ...options, id, updateKey: 0 };
    pending.set(id, 'add');
    setList([toast, ...current]);
    setTimer(toast);
    return id;
  }

  function update(
    id: string,
    options: ToastManagerUpdateOptions | ((toast: ToastObject) => ToastManagerUpdateOptions),
  ) {
    const toast = find(id);
    if (!toast) return;
    write(id, typeof options === 'function' ? options(toast) : options, false);
  }

  function write(
    id: string,
    options: ToastManagerUpdateOptions & { id?: unknown },
    restart: boolean,
  ) {
    // The function of `update` can change the list.
    const previous = find(id);
    if (!previous) return;
    const { id: _id, ...changes } = options;
    const next: ToastObject = { ...previous, ...changes, updateKey: (previous.updateKey ?? 0) + 1 };
    if (restart || !pending.has(id)) pending.set(id, restart ? 'add' : previous);
    setList(current.map((toast) => (toast === previous ? next : toast)));
    const delay = next.timeout ?? timeout;
    if (next.type === 'loading' || !(delay > 0)) clearTimer(id);
    else if (
      restart ||
      Object.hasOwn(changes, 'timeout') ||
      previous.type === 'loading' ||
      !timers.has(id)
    ) {
      setTimer(next);
    }
  }

  function close(id?: string, byKey = lastInputIsKey) {
    const before = current;
    const closing = id === undefined ? before : before.filter((toast) => toast.id === id);
    const [first] = closing;
    if (!first) return;
    const older = id !== undefined && byKey ? before.slice(before.indexOf(first) + 1) : null;
    const closedRoots = closing.map((toast) => rootElement(toast.id));
    const entries = focusRecords.get('') ?? [];
    for (const [index, toast] of closing.entries()) {
      const root = closedRoots[index];
      const record = focusRecords.get(toast.id);
      if (root)
        closedToasts.set(root, (leaving) => moveFocus(record, older, entries, byKey, leaving));
      clearTimer(toast.id);
      pending.delete(toast.id);
      dismiss(toast.id);
      focusRecords.delete(toast.id);
    }
    setList(id === undefined ? [] : before.filter((toast) => toast.id !== id));
    for (const toast of closing) toast.onClose?.();
    for (const toast of closing) {
      const mountedRoot = [...toRaw(roots)].some((root) => toRaw(root).id === toast.id);
      if (!mountedRoot && !find(toast.id)) toast.onRemove?.();
    }
    const region = viewport.value?.element;
    const active = region && activeElement(region.ownerDocument);
    const holder = closedRoots.find((root) => contains(root, active));
    if (holder) closedToasts.get(holder)?.();
    else if ((id === undefined || !current.length) && contains(region, active)) {
      moveFocus(undefined, null, entries, byKey);
    }
  }

  /**
   * Moves the focus to the record of a closed toast. With no record that takes it, after a close by
   * a key, the focus goes to the next older toast that is not inert, else to the next newer one. With
   * no such toast, and with `older` `null`, it goes out of the viewport, to the element that had it
   * before.
   */
  function moveFocus(
    record: readonly Element[] | undefined,
    older: readonly ToastObject[] | null,
    entries: readonly Element[],
    byKey: boolean,
    leaving?: Element,
  ) {
    if (record && focusRecord(record, byKey, leaving)) return;
    const olderIds = new Set(older?.map((toast) => toast.id));
    const newer = current.filter((toast) => !olderIds.has(toast.id)).reverse();
    const next =
      older &&
      [...current.filter((toast) => olderIds.has(toast.id)), ...newer]
        .map((toast) => rootElement(toast.id))
        .find((element) => element && !element.inert);
    if (next) next.focus({ focusVisible: true });
    else viewport.value?.returnFocus(() => focusRecord(entries, byKey, leaving), byKey);
  }

  function takeFocus(id: string, target: HTMLElement) {
    if (focusRecords.has(id)) return;
    const doc = target.ownerDocument;
    const active = activeElement(doc) ?? doc.body;
    const holder = [...focusRecords].find(([other]) => contains(rootElement(other), active));
    focusRecords.set(id, [active, ...(holder?.[1] ?? [])]);
    focusAs(target);
  }

  /**
   * Moves the focus to the first element of the record that takes it. An element in `leaving` or in
   * the root of a closed toast takes no focus. A record of `<body>` blurs the focus. Gives `true`
   * when the focus moved.
   */
  function focusRecord(record: readonly Element[], byKey: boolean, leaving?: Element) {
    // The root of a closed toast stays in the document until the next update, or for its leave.
    const gone: (Element | null)[] = [...toRaw(roots)]
      .map((registration) => toRaw(registration))
      .filter((registration) => !find(registration.id))
      .map((registration) => registration.element);
    gone.push(leaving ?? null);
    for (const target of record) {
      if (gone.some((element) => contains(element, target))) continue;
      const doc = target.ownerDocument;
      if (target === doc.body) (activeElement(doc) as HTMLElement | null)?.blur();
      else focusAs(target as HTMLElement, byKey ? 'keyboard' : '');
      if (activeElement(doc) === target) return true;
    }
    return false;
  }

  function promise<Value>(value: Promise<Value>, options: ToastManagerPromiseOptions<Value>) {
    const id = add({ ...optionsOf(options.loading), type: 'loading' });
    const handled = value
      .then((result) => {
        const changes = optionsOf(options.success, result);
        update(id, { ...changes, type: 'success', timeout: changes.timeout });
        return result;
      })
      .catch((error: unknown) => {
        const changes = optionsOf(options.error, error);
        update(id, { ...changes, type: 'error', timeout: changes.timeout });
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- The promise of the caller gave this reason.
        return Promise.reject(error);
      });
    // `createToastManager` gives each provider this function.
    if (Object.hasOwn(options, 'setPromise')) {
      (options as unknown as { setPromise: (handled: Promise<Value>) => void }).setPromise(handled);
    }
    return handled;
  }

  const places = computed(() => {
    const result = new Map<string, { index: number; offsetY: number }>();
    let offsetY = 0;
    list.value.forEach((toast, index) => {
      result.set(toast.id, { index, offsetY });
      offsetY += toast.height ?? 0;
    });
    return result;
  });

  function rootElement(id: string) {
    // Manager calls must not subscribe their caller to root changes.
    for (const registration of toRaw(roots)) {
      const root = toRaw(registration);
      if (root.id === id && root.element?.isConnected) return root.element;
    }
    return null;
  }

  function setInteraction(state: ToastInteraction) {
    if (state.hover !== undefined) hover.value = state.hover;
    if (state.focus !== undefined) {
      if (state.focus && !focusIn) batches.clear();
      focusIn = state.focus;
      focus.value = state.focus;
    }
    if (state.windowFocused !== undefined) windowFocused = state.windowFocused;
    if (state.hidden !== undefined) hidden = state.hidden;
    syncTimers();
  }

  function trackInput(doc: Document) {
    return mergeCleanups(
      addEventListener(doc, 'pointerdown', () => (lastInputIsKey = false), true),
      addEventListener(
        doc,
        'keydown',
        (event) => {
          // A copy of the text or a change of the window is no use of the toast with a key.
          if (!event.ctrlKey && !event.metaKey) lastInputIsKey = true;
        },
        true,
      ),
    );
  }

  function trackFocus(region: HTMLElement) {
    const doc = region.ownerDocument;
    const onFocusin = () => {
      const active = activeElement(doc);
      if (!active || active === doc.body || contains(region, active)) return;
      const inToasts = [...toastElements].some((toasts) => contains(toasts, active));
      for (const [id, record] of focusRecords) {
        // A toast of another provider counts only for the toasts with no `initialFocus`.
        if (id && inToasts) continue;
        const earlier = record.filter((each) => each !== active && each.isConnected);
        focusRecords.set(id, [active, ...earlier]);
      }
    };
    onFocusin();
    // The document gets no `focusin` for a move between two elements of one shadow root.
    return mergeCleanups(
      ...[doc, ...shadowRootsOf(region)].map((tree) =>
        addEventListener(tree, 'focusin', onFocusin, true),
      ),
    );
  }

  function onManagerEvent({ action, options }: ToastManagerEvent) {
    // The manager waits for the promise of each provider.
    if (action === 'promise') void promise(options.promise, options);
    else if (action === 'update') update(options.id, options.updates);
    else if (action === 'close') close(options.id);
    else add(options);
  }

  // A server mounts no provider, so a manager that each request shares gets no toast of a request,
  // and no timer starts there.
  onMounted(() => {
    mounted = true;
    // A deferred move or a slot edit can finish after the post effect and before the next Vue flush.
    const observer = new MutationObserver((records) => {
      if (pending.size && !move.value) return;
      const parent = parentElementOrShadowRoot(viewport.value?.element);
      if (
        move.value ||
        parent !== target.value ||
        records.some((record) => record.target !== parent)
      ) {
        announce(observer, records);
      }
    });
    onScopeDispose(() => observer.disconnect());
    watch(
      () => viewport.value?.portal(),
      (portal, before) => {
        const region = viewport.value?.element;
        if (!region || !portal || !before) {
          move.value = null;
          return;
        }
        if (move.value) return;
        const active = activeElement(region.ownerDocument);
        move.value = {
          from: before.disabled ? null : before.to,
          removed: false,
          focused: active && contains(region, active) ? (active as HTMLElement) : null,
        };
        // A wrapper can move with the viewport. Its parent can be the new target too.
        for (const tree of [...shadowRootsOf(region), region.ownerDocument]) {
          observer.observe(tree, { childList: true, subtree: true });
        }
      },
      { flush: 'sync' },
    );
    watchPostEffect(() => announce(observer, observer.takeRecords()));
    syncTimers();
    watch(
      () => props.toastManager,
      (manager, _, onCleanup) => {
        if (manager) onCleanup(manager[' subscribe'](onManagerEvent));
      },
      { immediate: true },
    );
  });
  onUnmounted(() => {
    mounted = false;
    syncTimers();
  });

  const context: ToastProviderForParts = {
    get toasts() {
      return list.value;
    },
    get expanded() {
      return hover.value || focus.value;
    },
    get leaving() {
      return leaving.value;
    },
    add,
    update,
    // A caller can give more arguments, as in `ids.forEach(close)`.
    close: (id) => close(id),
    promise,
    place: (id) => places.value.get(id) ?? { index: -1, offsetY: 0 },
    setHeight(id, height) {
      const toast = find(id);
      if (!toast || toast.height === height) return;
      setList(current.map((each) => (each === toast ? { ...toast, height } : each)));
    },
    addRoot(root) {
      roots.add(root);
      return () => {
        roots.delete(root);
      };
    },
    rootElement,
    addLeaving() {
      leaving.value += 1;
      let ended = false;
      return () => {
        if (ended) return;
        ended = true;
        leaving.value -= 1;
      };
    },
    setViewport(next) {
      viewport.value = next;
      const stop =
        next.element &&
        mergeCleanups(trackInput(next.element.ownerDocument), trackFocus(next.element));
      return () => {
        stop?.();
        if (viewport.value !== next) return;
        viewport.value = null;
        batches.clear();
      };
    },
    setInteraction,
    dismissAnnouncement(id) {
      if (!focusIn) dismiss(id);
    },
    takeFocus,
    returnFocusFromToasts(leaving) {
      const active = activeElement(leaving.ownerDocument);
      const holder = [...focusRecords].find(([id]) => contains(rootElement(id), active));
      return !!holder && focusRecord(holder[1], false, leaving);
    },
    forgetEntry() {
      // A popup that closes is `inert` or leaves the document, and an element in it then loses the
      // focus. The elements before it stay.
      const last = focusRecords.get('')?.[0];
      if (last?.isConnected && !closest(last, '[inert]')) focusRecords.set('', []);
    },
  };
  provide(providerKey, context);

  const target = shallowRef<Element | ShadowRoot | null>(null);
  const move = shallowRef<{
    from: PortalTarget;
    removed: boolean;
    focused: HTMLElement | null;
  } | null>(null);

  function updateTarget(records: MutationRecord[]) {
    const region = viewport.value?.element;
    const parent = parentElementOrShadowRoot(region);
    const snapshot = move.value;
    if (!snapshot && parent === target.value) return true;
    if (snapshot && region) {
      const portal = viewport.value?.portal();
      const to = portal?.disabled ? null : portal?.to;
      const destination = typeof to === 'string' ? region.ownerDocument.querySelector(to) : to;
      // Defer alone does not reinsert the viewport. A new selector for the same node does.
      snapshot.removed ||= records.some(({ removedNodes }) =>
        [...removedNodes].some((node) => node.contains(region)),
      );
      if (to !== snapshot.from && !snapshot.removed) return false;
      if (!region.isConnected || (to && !destination?.contains(region))) return false;
      move.value = null;
    }
    batches.clear();
    target.value = parent;
    if (region) {
      triggerRef(toastPortalMoved);
      const doc = region.ownerDocument;
      const focused = snapshot?.focused;
      if (focused && contains(region, focused) && activeElement(doc) === doc.body) {
        focused.focus({ preventScroll: true });
      }
    }
    return true;
  }

  let previous = new Map<string, RenderedMessage>();

  function announce(observer: MutationObserver, records: MutationRecord[]) {
    if (!updateTarget(records)) return;
    observer.disconnect();
    if (target.value) observer.observe(target.value, { childList: true });
    viewport.value?.restoreFocus();
    const messages = new Map<string, RenderedMessage>();
    const toasts = new Map(list.value.map((toast) => [toast.id, toast]));
    for (const root of roots) {
      const id = root.id;
      if (!root.element?.isConnected) continue;
      observer.observe(root.element, labelMutations);
      const text = root.text(observer, root.element);
      const toast = toasts.get(id);
      if (!target.value || !toast) continue;
      messages.set(id, { root, text });
      const before = previous.get(id);
      if (before?.root === root && before.text !== text && !pending.has(id)) {
        pending.set(id, toast);
      }
    }
    for (const [id, before] of previous) {
      const message = messages.get(id);
      if (before.root && message?.root !== before.root) dismiss(id);
      // A root can mount again with the same open toast and an update to its timeout alone.
      if (!message && toasts.has(id)) messages.set(id, { root: null, text: before.text });
    }
    const batch: Announcement[] = [];
    for (const [id, event] of pending) {
      const message = messages.get(id);
      const toast = toasts.get(id);
      if (!message?.root || !toast) continue;
      pending.delete(id);
      if (event !== 'add') {
        const before = previous.get(id);
        // At the first mount only the manager values before this flush are available.
        const unchanged = before
          ? before.text === message.text
          : event.title === toast.title && event.description === toast.description;
        if (unchanged) {
          // A deferred move can still have a row to mount from the preceding flush.
          if (event.priority !== toast.priority) dismiss(id);
          continue;
        }
      }
      dismiss(id);
      if (message.text) {
        batch.push({ id, text: message.text, high: toast.priority === 'high' });
      }
    }
    previous = messages;
    // Child mounts and portal registration can still run in this flush.
    if (pending.size) {
      queueMicrotask(() => {
        if (move.value) return;
        for (const id of pending.keys()) {
          if (find(id) === toasts.get(id)) pending.delete(id);
        }
      });
    }
    if (batch.length) batches.set(++lastKey, batch);
  }

  return { target, batches };
}

function optionsOf<Value>(
  options:
    string | ToastManagerUpdateOptions | ((value: Value) => string | ToastManagerUpdateOptions),
  value?: Value,
): ToastManagerUpdateOptions {
  const given = typeof options === 'function' ? options(value as Value) : options;
  return typeof given === 'string' ? { description: given } : given;
}

/** The provider of the part. A part with no provider throws an error that names it. */
export function injectToastProvider(part: string) {
  const provider = inject(providerKey, null);
  if (!provider) {
    throw createError(68, part);
  }
  return provider;
}

/** Gives the open toasts of the nearest provider and the methods that change them. */
export function useToastManager<Data extends object = any>(): UseToastManagerReturnValue<Data> {
  const provider = injectToastProvider('Toast.useToastManager()');
  return {
    toasts: computed(() => provider.toasts as ToastObject<Data>[]),
    add: provider.add,
    update: provider.update,
    close: provider.close,
    promise: provider.promise,
  };
}
