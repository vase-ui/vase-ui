import {
  computed,
  inject,
  mergeProps,
  nextTick,
  onMounted,
  provide,
  shallowReactive,
  shallowRef,
  useAttrs,
  watch,
  type InjectionKey,
} from 'vue';
import { fieldKey, type FieldForControl } from '../../field/control';
import { useInDisabledFieldset } from '../../fieldset/part';
import type { PopoverPositionerProps, PopoverRootChangeEventDetails } from '../../popover/types';
import type { ChangeEventDetails, GenericEventDetails } from '../changeEventDetails';
import { createError } from '../createError';
import { isKind } from '../date-time/temporal';
import { byDocumentOrder } from '../element';
import { useModel } from '../model';
import { contains } from '../shadowDom';
import { useValueCommit } from '../valueCommit';
import { usePickerLeave, type PickerPopover } from './focus';

/** What a picker root gives to its parts. The properties are reactive. */
export interface PickerForPart<Value, Template = Value> {
  /** `null` while the picker has no value. */
  readonly value: Value | null;
  /** The text of the value in the locale of the root, or `undefined` with no text. */
  readonly text: string | undefined;
  /** The value that gives a new value its kind, calendar, zone, and the units that a part does not set. */
  readonly template: Template;
  /** `null` before the mount. */
  readonly today: Temporal.PlainDate | null;
  /** By the prop, a disabled `Field` or a disabled fieldset. */
  readonly disabled: boolean;
  readonly readonly: boolean;
  readonly closeOnSelect: boolean;
  /** The `Field` around the picker. */
  readonly field: FieldForControl | null;
  readonly firstField: HTMLElement | undefined;
  readonly firstTrigger: HTMLElement | undefined;
  /** The default anchor of the popup. With `undefined`, the popup is at the trigger. */
  readonly anchor: PopoverPositionerProps['anchor'];
  /**
   * A change of the user. The root emits `valueChange` with `details`, and then takes the value.
   * Returns `false` when a listener cancels the change.
   */
  commit(value: Value | null, details: ChangeEventDetails): boolean;
  /** Takes the value with `update:modelValue` only, as `clear()` of a field part. */
  set(value: Value | null): void;
  /**
   * A native reset of a form: the root takes the model of its mount, else its `defaultValue`, one
   * time for each event.
   */
  reset(event: Event): void;
  /**
   * The user ended an entry: a pick in the popup, or a key, a clear or a fill in a field. The root
   * also ends the entry when the focus leaves its parts.
   */
  endEntry(reason: string, event: Event): void;
  /** Adds a function that tells if a field has a partial entry, which holds each commit. */
  addPartial(partial: () => boolean): () => void;
  addField(element: HTMLElement): () => void;
  addTrigger(element: HTMLElement): () => void;
  /** Adds another element that can have the focus. `Popup` gives its popover. */
  addPart(element: HTMLElement, popover?: PickerPopover): () => void;
}

const pickerKey: InjectionKey<PickerForPart<unknown, unknown>> = Symbol(
  process.env.NODE_ENV !== 'production' ? 'picker' : undefined,
);

/** The nearest picker, for a part that the pickers share. With no root, it throws an error. */
export function injectPicker(part: string): PickerForPart<unknown, unknown> {
  const picker = inject(pickerKey, null);
  if (!picker) {
    throw createError(76, part);
  }
  return picker;
}

export interface PickerProps<Value> {
  modelValue?: Value | null | undefined;
  defaultValue?: Value | null | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  modal?: boolean | 'trap-focus' | undefined;
  closeOnSelect?: boolean | undefined;
  disabled?: boolean | undefined;
  readonly?: boolean | undefined;
  timeZone?: string | undefined;
}

// The day of the template before the mount. No user event comes before the mount, so no value
// gets it.
const FIXED_DAY = '1970-01-01';

/**
 * The value, the template, today, the state and the popover of a picker. The root of each family
 * calls it in `setup`, and adds what only its own parts read.
 */
export function usePicker<Value, Template = Value>(
  props: PickerProps<Value>,
  options: {
    emitChange(value: Value | null, details: ChangeEventDetails): void;
    emitModel(value: Value | null): void;
    emitCommit(value: Value | null, details: GenericEventDetails): void;
    emitOpenChange(open: boolean, details: PopoverRootChangeEventDetails): void;
    emitOpen(open: boolean): void;
    /** The template that a value gives: the first end of a range that has a value. */
    templateOf?: (value: Value) => Template | null;
    same(a: Value | null, b: Value | null): boolean;
    textOf(value: Value): string | undefined;
    /** The template of a picker that never had a value, from today. */
    fallback(today: Temporal.PlainDate): Template;
    /** `closeOnSelect` when the prop is absent. */
    closes(template: Template): boolean;
    /** The default anchor of the popup. With no function, it is the first field. */
    anchor?: () => PopoverPositionerProps['anchor'];
  },
) {
  const field = inject(fieldKey, null);
  // In the popup of another picker, the `Field` of that picker hears only from that picker.
  const isFieldOfOuter = !!field && inject(pickerKey, null)?.field === field;
  const first = (props.modelValue !== undefined ? props.modelValue : props.defaultValue) ?? null;
  const model = useModel<Value | null>(() => props.modelValue, first);
  const value = model.value;
  const templateOf = options.templateOf ?? ((candidate: Value) => candidate as unknown as Template);
  const filled = (candidate: Value | null | undefined) =>
    candidate == null ? undefined : (templateOf(candidate) ?? undefined);
  // A value that becomes empty keeps its kind for the next value.
  const lastValue = shallowRef(filled(first));
  watch(value, (next) => (lastValue.value = filled(next) ?? lastValue.value));

  const today = shallowRef<Temporal.PlainDate | null>(null);
  const template = computed(
    () =>
      filled(value.value) ??
      filled(props.defaultValue) ??
      lastValue.value ??
      options.fallback(today.value ?? Temporal.PlainDate.from(FIXED_DAY)),
  );
  const text = computed(() => (value.value === null ? undefined : options.textOf(value.value)));
  function readClock() {
    const current = template.value;
    const zone = isKind(current, 'zonedDateTime') ? current.timeZoneId : undefined;
    today.value = Temporal.Now.plainDateISO(props.timeZone ?? zone);
  }
  onMounted(readClock);
  // A parent that writes `true` opens the popup with no `update:open` of `Popover.Root`.
  watch(
    () => props.open,
    (open) => {
      if (open) readClock();
    },
  );

  const fields = shallowReactive<HTMLElement[]>([]);
  const triggers = shallowReactive<HTMLElement[]>([]);
  const firstOf = (list: HTMLElement[]) => [...list].sort(byDocumentOrder)[0];
  const firstField = computed(() => firstOf(fields));
  const firstTrigger = computed(() => firstOf(triggers));
  const inDisabledFieldset = useInDisabledFieldset(() => firstField.value ?? firstTrigger.value);
  const disabled = computed(
    () => !!props.disabled || !!field?.disabled || inDisabledFieldset.value,
  );
  const partials = new Set<() => boolean>();
  const entry = useValueCommit<Value | null>({
    value,
    same: (a, b) => options.same(a, b),
    partial: () => [...partials].some((partial) => partial()),
    emit: (next, details) => options.emitCommit(next, details),
  });
  const addPart = usePickerLeave((event, popup) => {
    entry.end('input-blur', event);
    const from = event.target as Element;
    // The popup can close, so a leave of it gives the `Field` a part that stays.
    const outside = [firstField.value, firstTrigger.value].find(
      (part) => part && !contains(popup, part),
    );
    const left = [...fields, ...triggers].some((part) => contains(part, from))
      ? from
      : (outside ?? firstField.value);
    if (left && !isFieldOfOuter) field?.onLeave(left);
  });
  const add = (list: HTMLElement[], element: HTMLElement) => {
    list.push(element);
    const removePart = addPart(element);
    return () => {
      removePart();
      list.splice(list.indexOf(element), 1);
    };
  };

  let lastReset: Event | undefined;

  function commit(next: Value | null, details: ChangeEventDetails) {
    // A listener of the developer on the part cancelled the change.
    if (details.isCanceled) return false;
    options.emitChange(next, details);
    if (details.isCanceled) return false;
    entry.change(next);
    model.setOwn(next);
    options.emitModel(next);
    // A controlled parent answers in its next render. A field root also calls `onEdit` for its own
    // change, and a second call changes nothing.
    if (field) void nextTick(() => field.onEdit());
    return true;
  }

  function set(next: Value | null) {
    if (!options.same(next, value.value)) {
      model.setOwn(next);
      options.emitModel(next);
    }
    entry.drop();
  }

  const picker = {
    get value() {
      return value.value;
    },
    get text() {
      return text.value;
    },
    get template() {
      return template.value;
    },
    get today() {
      return today.value;
    },
    get disabled() {
      return disabled.value;
    },
    get readonly() {
      return !!props.readonly;
    },
    get closeOnSelect() {
      return props.closeOnSelect ?? options.closes(template.value);
    },
    field,
    get firstField() {
      return firstField.value;
    },
    get firstTrigger() {
      return firstTrigger.value;
    },
    get anchor() {
      return options.anchor ? options.anchor() : firstField.value;
    },
    commit,
    set,
    reset(event: Event) {
      // The two fields of a range call it for one reset. A controlled value changes only at the
      // next render, so a second call would emit again.
      if (event === lastReset) return;
      lastReset = event;
      set(model.resetValue(props.defaultValue ?? null));
      field?.onReset();
    },
    endEntry: (reason: string, event: Event) => entry.end(reason, event),
    addPartial(partial: () => boolean) {
      partials.add(partial);
      return () => partials.delete(partial);
    },
    addField: (element: HTMLElement) => add(fields, element),
    addTrigger: (element: HTMLElement) => add(triggers, element),
    addPart,
  } satisfies PickerForPart<Value, Template>;
  provide(pickerKey, picker);

  const attrs = useAttrs();
  const popover = shallowRef<{ close(): void } | null>(null);

  return {
    picker,
    /** The ref of the `Popover.Root` that the root renders. */
    setPopover: (value: unknown) => {
      popover.value = value as { close(): void } | null;
    },
    /** The props of that `Popover.Root`. */
    popoverProps: () =>
      mergeProps(attrs, {
        open: props.open,
        defaultOpen: props.defaultOpen,
        modal: props.modal,
        handle: undefined,
        triggerId: undefined,
        defaultTriggerId: undefined,
        onOpenChange: (open: boolean, details: PopoverRootChangeEventDetails) =>
          options.emitOpenChange(open, details),
        'onUpdate:open': (open: boolean) => {
          if (open) readClock();
          options.emitOpen(open);
        },
      }),
    close: () => popover.value?.close(),
  };
}

/** One object with the properties of `a` and of `b`. A getter stays a getter, so it stays reactive. */
export function mergeGetters<A extends object, B extends object>(a: A, b: B): A & B {
  return Object.defineProperties(
    {},
    { ...Object.getOwnPropertyDescriptors(a), ...Object.getOwnPropertyDescriptors(b) },
  ) as A & B;
}
