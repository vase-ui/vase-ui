import type { CSSProperties } from 'vue';

const visuallyHiddenBase: CSSProperties = {
  clipPath: 'inset(50%)',
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  border: 0,
  padding: 0,
  width: '1px',
  height: '1px',
  margin: '-1px',
};

// Just above the viewport: many fixed elements of 1px inside it can make Chrome drop frames.
export const visuallyHidden: CSSProperties = {
  ...visuallyHiddenBase,
  position: 'fixed',
  margin: 0,
  top: '-1px',
  left: 0,
};

/** The attributes of a tab stop that moves the focus on at once. */
export const sentinel = { tabindex: 0, 'aria-hidden': 'true', style: visuallyHidden } as const;

export const visuallyHiddenInput: CSSProperties = {
  ...visuallyHiddenBase,
  position: 'absolute',
};
