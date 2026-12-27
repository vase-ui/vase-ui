import { toValue, watch, type MaybeRefOrGetter } from 'vue';

type FormControl = HTMLInputElement | HTMLTextAreaElement | null;
/** The element of a part that a form can own, or the elements of a group. */
type FormControls = MaybeRefOrGetter<FormControl | readonly FormControl[]>;

/**
 * Listens to an event of each form that owns one of the controls, while a control is mounted.
 * `reset` and `formdata` bubble from the form, so the listener is on the root node of the first
 * control. It follows the forms that own the controls at the event, also one that a `form`
 * attribute names, and it runs one time for each event of a form.
 */
export function useFormListener<Type extends keyof HTMLElementEventMap>(
  controls: FormControls,
  type: Type,
  listener: (event: HTMLElementEventMap[Type]) => void,
) {
  const elements = () => [toValue(controls)].flat();
  watch(
    () => elements().find((el) => el),
    (el, _, onCleanup) => {
      if (!el) return;
      // eslint-disable-next-line no-restricted-syntax -- The forms of the controls are read at each event. Only a move by `Teleport` into another root node goes unseen, and then the element leaves its form too.
      const root = el.getRootNode();
      const onEvent = (event: Event) => {
        // A form acts only on the controls that it owns at that moment: an element that
        // `KeepAlive` holds has no form.
        if (elements().some((element) => element?.form === event.target)) {
          listener(event as HTMLElementEventMap[Type]);
        }
      };
      root.addEventListener(type, onEvent, true);
      onCleanup(() => root.removeEventListener(type, onEvent, true));
    },
    { flush: 'post' },
  );
}

/**
 * Calls `onReset` after each native reset of a form that owns one of the controls, when no listener
 * prevented the reset. Vue writes the `value` attribute of an `<input>` and the `checked`
 * attribute at each value, so the form resets such a control to its last value, and the part gives
 * the value of the reset itself. The default value of a `<textarea>` is its text and not its
 * `value` attribute, so the reset empties it. A part that takes a `<textarea>` writes its value
 * again in `onReset`.
 */
export function useFormReset(controls: FormControls, onReset: (event: Event) => void) {
  useFormListener(controls, 'reset', (event) => {
    // A later listener can still prevent the reset, so the part waits for the end of the event.
    setTimeout(() => {
      if (!event.defaultPrevented) onReset(event);
    });
  });
}
