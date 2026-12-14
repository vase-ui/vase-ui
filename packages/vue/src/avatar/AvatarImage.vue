<script setup lang="ts">
import { computed, mergeProps, onMounted, onScopeDispose, useAttrs, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useIsHydrated } from '../common/hydration';
import { injectAvatarRoot } from './root';
import type {
  AvatarImageEmits,
  AvatarImageProps,
  AvatarImageState,
  ImageLoadingStatus,
} from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<AvatarImageProps>();
const emit = defineEmits<AvatarImageEmits>();
defineSlots<{
  element?(scope: ElementSlotProps<AvatarImageState>): unknown;
}>();

// WebKit starts the request when `src` is set, before a later `loading`, `srcset` or request option
// has an effect (test/measurements/avatar.test.ts, "WebKit requests src at once in an img that gets
// src first and lazy, srcset and the request options later, before it is in the document"). So the
// sources come last.
const REQUEST_OPTIONS = ['crossorigin', 'referrerpolicy'] as const;
const SOURCES = ['sizes', 'srcset', 'src'] as const;

const root = injectAvatarRoot('Image');
const mounted = useIsHydrated();
const owner = Symbol();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLImageElement>();
const shows = computed(() => props.keepMounted || root.state.imageLoadingStatus === 'loaded');

// Vue keeps the listeners of a removed element, and the browser loads its picture after the part
// unmounts.
let unmounted = false;

function setStatus(status: ImageLoadingStatus) {
  if (unmounted) return;
  const changed = status !== root.state.imageLoadingStatus;
  root.setStatus(owner, status);
  if (changed) emit('loadingStatusChange', status);
}

function readStatus(image: HTMLImageElement): ImageLoadingStatus {
  if (!image.complete) return 'loading';
  return image.naturalWidth > 0 ? 'loaded' : 'error';
}

function readWhenSelected(image: HTMLImageElement) {
  const read = () => setStatus(readStatus(image));
  // Firefox selects the source of `srcset` one microtask after the change
  // (test/measurements/avatar.test.ts, "a picture that the document has").
  if (image.hasAttribute('srcset')) queueMicrotask(read);
  else read();
}

/** The request attributes that the developer gave, in the order of `names`. */
function given(names: readonly (typeof REQUEST_OPTIONS | typeof SOURCES)[number][]) {
  const values: Record<string, string> = {};
  for (const name of names) {
    const value = props[name];
    if (value !== undefined) values[name] = value;
  }
  return values;
}

// Without `keepMounted`, an image outside the document loads the picture, and the element renders
// only a loaded picture. The default flush gives the status to the render of the same update.
onMounted(() => {
  watch(
    () => (props.keepMounted ? undefined : given([...REQUEST_OPTIONS, ...SOURCES])),
    (attributes, _, onCleanup) => {
      if (!attributes) return;
      const image = new Image();
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      const { signal } = controller;
      image.addEventListener('load', () => setStatus('loaded'), { signal });
      image.addEventListener('error', () => setStatus('error'), { signal });
      for (const [name, value] of Object.entries(attributes)) image.setAttribute(name, value);
      readWhenSelected(image);
    },
    { immediate: true },
  );
});

// With `keepMounted`, the element loads the picture. The browser sends no event when a source
// changes, and the picture can load before the hydration, so the part reads each new element and
// each change of its request attributes. Without `keepMounted`, the part reads no element: Firefox
// does not complete a lazy `<img>` with `srcset` below the view (test/measurements/avatar.test.ts,
// "in Firefox, a lazy img with a srcset that the document has is not complete below the view").
watch(
  () => (props.keepMounted ? element.value : null),
  (image, _, onCleanup) => {
    if (!image) return;
    const observer = new MutationObserver(() => readWhenSelected(image));
    observer.observe(image, { attributeFilter: [...REQUEST_OPTIONS, ...SOURCES] });
    onCleanup(() => observer.disconnect());
    readWhenSelected(image);
  },
  { flush: 'post' },
);

onScopeDispose(() => {
  unmounted = true;
  root.setStatus(owner, 'idle');
});

// The listener reads the element of the part: Firefox sends the `load` event of a source after a
// new source replaced it (test/measurements/avatar.test.ts, "Firefox sends the load event of a
// source that a new source replaced in the same task"), and an element that the slot replaced can
// load after the new one. A component that gives the part no element gives the target of the
// event.
function onLoadOrError(event: Event) {
  if (!mounted.value) return;
  setStatus(readStatus(element.value ?? (event.currentTarget as HTMLImageElement)));
}

defineExpose({ element });

function elementProps() {
  const status = root.state.imageLoadingStatus;
  return mergeProps(
    given(REQUEST_OPTIONS),
    props.keepMounted
      ? {
          'data-loading': status === 'loading' ? '' : undefined,
          'data-error': status === 'error' ? '' : undefined,
          // The fallback names the avatar until the picture loads.
          'aria-hidden': status === 'loaded' ? undefined : 'true',
          onLoad: onLoadOrError,
          onError: onLoadOrError,
        }
      : {},
    attrs,
    given(SOURCES),
  );
}

// With no `alt`, some screen readers read the name of the file.
function imageProps() {
  const merged = elementProps();
  merged.alt ??= '';
  return merged;
}
</script>

<template>
  <slot
    v-if="shows && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="root.state"
  />
  <img v-else-if="shows" v-bind="imageProps()" :ref="setElement" />
</template>
