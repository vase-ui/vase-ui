import { computed, onUpdated, shallowRef, useId, watch, type Ref } from 'vue';
import type { Named } from './registry';

/**
 * The `id` of the developer. HTML gives an id no white space, and white space separates the ids of
 * `aria-labelledby`, so an `id` of white space only counts as no `id`.
 */
export function givenId(id: string | undefined): string | undefined {
  return id?.trim() ? id : undefined;
}

/** The `id` of the first of `labels` whose element has one. */
export function firstId(labels: readonly Named[]) {
  return labels.find((label) => label.id)?.id;
}

/**
 * The ids of a part that another part names, such as a label in `aria-labelledby`. The part writes
 * `ownId` on its element: the `id` of the developer, else `defaultId`. The other part names `id`,
 * the one that the element has. The `element` slot or a component in `as` can give the element
 * another `id`, or none. With no element, `id` is `ownId`, so a hydration starts from the ids of
 * the server HTML.
 *
 * The part reads the `id` of its element after each update of its own. An update of the `element`
 * slot in `MergedProps` is none, so the part gives `read` to `@vue:updated` of `MergedProps`.
 */
export function useElementId(
  element: Readonly<Ref<Element | null>>,
  id: () => string | undefined,
  defaultId = useId(),
) {
  const ownId = computed(() => givenId(id()) ?? defaultId);
  const idOfElement = shallowRef<string | undefined>(ownId.value);
  function read() {
    idOfElement.value = element.value ? givenId(element.value.id) : ownId.value;
  }
  watch(element, read, { flush: 'post' });
  onUpdated(read);
  return {
    read,
    get ownId() {
      return ownId.value;
    },
    get id() {
      return idOfElement.value;
    },
  };
}
