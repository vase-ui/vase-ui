/** The element of a part: its own, the tag of `as`, or the element of the `element` slot. */
export type PartShape = 'own' | 'as' | 'slot';

/** The props of a fixture of `testGivenAttributes`. */
export interface GivenAttributesProps {
  /** The name of the part of the test, such as `Tabs.Tab`. */
  part: string;
  shape: PartShape;
  tag: string;
  attributes: Record<string, unknown>;
  /** The part did its action. */
  onAct?: () => void;
}

/**
 * The props of `PartInShape` for the part `name` of a fixture. The part of the test gets the shape
 * and the attributes of the test, and each other part renders as it is. `own` has the props that
 * the fixture gives to the part.
 */
export function shapeOf(
  { part, shape, tag, attributes }: GivenAttributesProps,
  name: string,
  own: Record<string, unknown> = {},
) {
  return part === name
    ? { shape, tag, attributes: { ...own, ...attributes } }
    : { attributes: own };
}
