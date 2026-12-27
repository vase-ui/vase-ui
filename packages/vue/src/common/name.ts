export const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

/**
 * The developer gave the element a name. AccName 1.2 skips a blank `aria-label` and a blank
 * `aria-labelledby`, so neither is a name.
 */
export const hasName = (attrs: Record<string, unknown>) =>
  isText(attrs['aria-label']) || isText(attrs['aria-labelledby']);
