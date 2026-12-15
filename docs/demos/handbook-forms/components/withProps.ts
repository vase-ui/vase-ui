import PartWithProps from './PartWithProps.vue';

/** The caller can override a default. Its class follows the default class. */
export function withProps<Part>(part: Part, defaults: Record<string, unknown>): Part {
  return {
    ...PartWithProps,
    props: {
      wrappedComponent: { default: () => part },
      defaults: { default: () => defaults },
    },
  } as Part;
}
