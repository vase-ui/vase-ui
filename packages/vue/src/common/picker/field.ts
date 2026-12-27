import { computed, inject, provide, shallowRef, watch } from 'vue';
import { fieldKey, type FieldForControl } from '../../field/control';
import { dateTimeFieldHostKey } from '../date-time-field/field';
import { useFormReset } from '../formEvents';
import { usePickerPopup } from './popup';
import type { PickerForPart } from './root';

/** What a field root exposes to the field part that renders it. */
export interface FieldRootExposed {
  element: HTMLElement | null;
  inputElement: HTMLInputElement | null;
  clear(): void;
}

/**
 * The keys of `Props` that a wrapper owns. A key that `Props` does not have is a type error, so a
 * renamed prop of the inner part breaks the build.
 */
export type OwnedKeys<Props, Keys extends keyof Props> = Keys;

/** Connects the entries of the field root in the part to the picker. */
export function provideFieldHost(picker: PickerForPart<unknown>, groupId?: string) {
  provide(dateTimeFieldHostKey, {
    groupId,
    addPartial: (partial) => picker.addPartial(partial),
    endEntry: (reason, event) => picker.endEntry(reason, event),
  });
}

/**
 * What the field parts of the pickers share: the element and the entries in the root, the native
 * reset, and Alt+ArrowDown. The part binds `setField` as the ref of its field root.
 */
export function usePickerField(picker: PickerForPart<unknown>, part: string, groupId?: string) {
  provideFieldHost(picker, groupId);
  const popup = usePickerPopup(part);
  const field = shallowRef<FieldRootExposed | null>(null);
  const element = computed(() => field.value?.element ?? null);
  const inputElement = computed(() => field.value?.inputElement ?? null);

  watch(
    element,
    (el, _, onCleanup) => {
      if (el) onCleanup(picker.addField(el));
    },
    { flush: 'post' },
  );
  useFormReset(inputElement, (event) => picker.reset(event));
  // The root gives a leave and a native reset to the `Field`. The focus can go from the field to
  // another part of the picker. The field root has the value of the picker as its model, so its
  // reset would give the model of its mount, also after a change of `defaultValue`.
  const outer = inject(fieldKey, null);
  if (outer) {
    const none = { value() {} };
    provide(fieldKey, Object.create(outer, { onLeave: none, onReset: none }) as FieldForControl);
  }

  function onKeydown(event: KeyboardEvent) {
    if (
      event.key !== 'ArrowDown' ||
      !event.altKey ||
      event.shiftKey ||
      event.ctrlKey ||
      event.defaultPrevented ||
      picker.readonly
    ) {
      return;
    }
    event.preventDefault();
    popup.openByKey(event, picker.firstTrigger);
  }

  return {
    setField(value: unknown) {
      field.value = value as FieldRootExposed | null;
    },
    element,
    inputElement,
    onKeydown,
    /** Empties each segment of the field root. */
    clearSegments() {
      field.value?.clear();
    },
  };
}
