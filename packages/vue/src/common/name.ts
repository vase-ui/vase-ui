export const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

/**
 * The developer gave the element a name. AccName 1.2 skips a blank `aria-label` and a blank
 * `aria-labelledby`, so neither is a name.
 */
export const hasName = (attrs: Record<string, unknown>) =>
  isText(attrs['aria-label']) || isText(attrs['aria-labelledby']);

/**
 * The attributes of the developer, for a merge after the attributes of a part that names or
 * describes itself. A name of the developer replaces each name of the part, and a description
 * replaces its description. A blank or an `undefined` value is not given, and `null` removes that
 * attribute of the part.
 */
export function withGivenLabels(attrs: Record<string, unknown>) {
  const {
    'aria-label': label,
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    ...given
  } = attrs;
  const named = hasName(attrs);
  if (named || label === null) given['aria-label'] = label;
  if (named || labelledBy === null) given['aria-labelledby'] = labelledBy;
  if (isText(describedBy) || describedBy === null) given['aria-describedby'] = describedBy;
  return given;
}
