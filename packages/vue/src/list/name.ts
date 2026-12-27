import { hasName, isText } from '../common/name';

/**
 * The name of a list, for a merge after the attributes of the developer: the name that its control
 * has. The order follows AccName 1.2. `labelledBy` is `aria-labelledby` of the control with no name
 * of the developer, and `nativeLabelId` is a `<label>`, which also names a control whose
 * `aria-labelledby` is `null`.
 */
export function listNameFromControl(
  listAttrs: Record<string, unknown>,
  controlAttrs: Record<string, unknown> = {},
  labelledBy: string | undefined,
  nativeLabelId: string | undefined,
): { 'aria-labelledby'?: string; 'aria-label'?: string } {
  if (hasName(listAttrs) || listAttrs['aria-labelledby'] === null) return {};
  const { 'aria-labelledby': given, 'aria-label': label } = controlAttrs;
  if (isText(given)) return { 'aria-labelledby': given };
  if (isText(label)) return { 'aria-label': label };
  const id = (given === null ? undefined : labelledBy) ?? nativeLabelId;
  return id ? { 'aria-labelledby': id } : {};
}
