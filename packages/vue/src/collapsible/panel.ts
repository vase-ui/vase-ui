import { computed, onScopeDispose, onUpdated, watch, type Ref } from 'vue';
import { useElementId } from '../common/id';
import type { CollapsiblePart } from './part';

// With `normal`, no alignment moves the content out of a box of height 0, so the scroll size is the
// size of the content in the three browsers (test/measurements/collapsible.test.ts).
const ALIGNMENT = ['justify-content', 'align-content', 'align-items', 'justify-items'];

/** The behavior of `Collapsible.Panel` and `Accordion.Panel`. */
export function useCollapsiblePanel(
  part: CollapsiblePart,
  options: {
    element: Readonly<Ref<HTMLElement | null>>;
    id: () => string | undefined;
    keepMounted: () => boolean;
    hiddenUntilFound: () => boolean;
    /** The names of the CSS variables of the height and of the width. */
    variables: readonly [height: string, width: string];
  },
) {
  const ids = useElementId(options.element, options.id);
  onScopeDispose(part.addPanel(ids));
  // The variables with the last height and width. A panel that did not open yet has none.
  let sizes: [name: string, value: string][] = [];
  let measured: HTMLElement | null = null;

  watch(() => part.open, writeSize);
  // A new element, and a kept element that shows, get the size that they have at their closed style.
  watch(
    [options.element, () => part.open],
    ([element, open]) => {
      if (element && open) writeSize();
    },
    { flush: 'post' },
  );
  // Vue removes the whole `style` attribute with the last style of the developer. A new element gets
  // its own size: with the last one, its content could not measure less.
  onUpdated(() => {
    const element = options.element.value;
    if (!element || element !== measured) return;
    if (!element.style.getPropertyValue(options.variables[0])) writeVariables(element.style);
  });

  function writeSize() {
    const element = options.element.value;
    if (!element) return;
    measured = element;
    const { style } = element;
    const saved = ALIGNMENT.map(
      (name) => [name, style.getPropertyValue(name), style.getPropertyPriority(name)] as const,
    );
    for (const name of ALIGNMENT) style.setProperty(name, 'normal', 'important');
    const [height, width] = options.variables;
    sizes = [
      [height, `${element.scrollHeight}px`],
      [width, `${element.scrollWidth}px`],
    ];
    for (const [name, value, priority] of saved) style.setProperty(name, value, priority);
    writeVariables(style);
  }
  function writeVariables(style: CSSStyleDeclaration) {
    for (const [name, value] of sizes) style.setProperty(name, value);
  }

  function onBeforematch(event: Event) {
    // The event bubbles from a panel in the panel.
    if (event.target !== event.currentTarget) return;
    part.request(true, 'none', event);
    // The browser removes `hidden` after the event, and Vue writes it only when the state changes.
    // A task runs after the removal and after the render of a parent that takes the change
    // (test/measurements/collapsible.test.ts).
    setTimeout(() => {
      if (!part.open) options.element.value?.setAttribute('hidden', 'until-found');
    });
  }

  // Vue writes `false` as the attribute `hidden="false"` on an element that is not HTML.
  const hidden = () =>
    part.open ? undefined : options.hiddenUntilFound() ? ('until-found' as const) : true;
  // The CSS of a developer can show a closed panel to animate it. Find-in-page does not search
  // `inert` content, and the browser keeps `hidden="until-found"` content out of the focus order
  // (test/measurements/collapsible.test.ts).
  const inert = () => (part.open || options.hiddenUntilFound() ? undefined : true);

  return {
    ids,
    /** The element is in the DOM. */
    shown: computed(() => part.open || options.keepMounted() || options.hiddenUntilFound()),
    inert,
    onBeforematch,
    /**
     * `hidden`, then the attributes of the developer. The hydration writes each attribute that the
     * template names, and it writes none of the names in a `v-bind`. So a panel of the server HTML
     * that find-in-page opened before the hydration keeps its text visible.
     */
    givenProps: (attrs: Record<string, unknown>) => ({ hidden: hidden(), ...attrs }),
    /** The attributes of the panel in the template, for `as` and the `element` slot. */
    ownProps: () => ({
      id: ids.ownId,
      inert: inert(),
      'data-disabled': part.disabled ? '' : undefined,
      onBeforematch,
    }),
  };
}
