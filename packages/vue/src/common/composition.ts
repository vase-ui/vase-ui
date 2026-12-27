import { shallowRef, watch } from 'vue';
import { platform } from './platform';

type TextElement = HTMLInputElement | HTMLTextAreaElement;

/**
 * The composition of an input method in a text input that shows `text`. The input renders
 * `composed` while it is not `null`, because a write of another text ends the composition.
 * `write` gets each typed text, and a composed text at its end, so that a list does not filter
 * half a word.
 */
export function useComposition(text: () => string, write: (text: string, event: Event) => void) {
  const composed = shallowRef<string | null>(null);
  let ended = false;

  // A new text, such as that of a pick, replaces the composed text.
  watch(text, () => (composed.value = null));

  return {
    composed,
    listeners: {
      onInput(event: Event) {
        const { value } = event.currentTarget as TextElement;
        if (composed.value !== null) {
          composed.value = value;
          return;
        }
        // WebKit sends the last `input` of a composition after `compositionend`
        // (https://bugs.webkit.org/show_bug.cgi?id=165004).
        if (ended && (event as Partial<InputEvent>).inputType?.includes('Composition')) return;
        write(value, event);
      },
      onCompositionstart(event: CompositionEvent) {
        // Some Android keyboards compose each word, and a part that waits for its end never filters.
        if (platform.os.android) return;
        composed.value = (event.currentTarget as TextElement).value;
      },
      onCompositionend(event: CompositionEvent) {
        if (composed.value === null) return;
        composed.value = null;
        ended = true;
        setTimeout(() => (ended = false));
        write((event.currentTarget as TextElement).value, event);
      },
    },
  };
}
