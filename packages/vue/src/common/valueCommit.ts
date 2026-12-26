import { nextTick, watch, type Ref } from 'vue';
import type { GenericEventDetails } from './changeEventDetails';

/**
 * The `valueCommitted` of a part that sends many changes for one entry of the user. The end of an
 * entry sends the value of the part, unless it is the value of the last commit or the last value
 * that the parent wrote.
 */
export function useValueCommit<Value, Reason extends string = string>(options: {
  value: Readonly<Ref<Value>>;
  same(a: Value, b: Value): boolean;
  /** The entry has no whole value yet, so its end commits nothing. */
  partial(): boolean;
  emit(value: Value, details: GenericEventDetails<Reason>): void;
}) {
  const { value } = options;
  let committed = value.value;
  /** The last change of the entry, until its commit. */
  let sent: { value: Value } | undefined;
  /** Resolves after the render in which a controlled parent answers the last change. */
  let answer: Promise<void> | undefined;

  // A parent can answer in a later task, with the value of the change.
  watch(value, (current, previous) => {
    if (answer || options.same(current, previous)) return;
    if (sent && options.same(current, sent.value)) return;
    committed = current;
    sent = undefined;
  });

  function commit(reason: Reason, event: Event) {
    if (!sent || options.partial()) return;
    sent = undefined;
    if (options.same(value.value, committed)) return;
    committed = value.value;
    options.emit(committed, { reason, event });
  }

  return {
    /**
     * The user changes the value. Call it before `update:modelValue`, whose listener can move the
     * focus and so end the entry.
     */
    change(next: Value) {
      sent = { value: next };
      // The listener queues the render that `nextTick` waits for.
      const answered = Promise.resolve()
        .then(() => nextTick())
        .then(() => {
          if (answer === answered) answer = undefined;
        });
      answer = answered;
    },
    /** The user ended the entry. */
    end(reason: Reason, event: Event) {
      if (answer) void answer.then(() => commit(reason, event));
      else commit(reason, event);
    },
    /** A reset of the form or code changed the value. */
    drop() {
      committed = value.value;
      sent = undefined;
      answer = undefined;
    },
  };
}
