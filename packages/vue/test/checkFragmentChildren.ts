import { Fragment, transformVNodeArgs } from 'vue';

export function checkFragmentChildren() {
  // A Vapor slot reads a virtual DOM Fragment before Vue normalizes its children.
  transformVNodeArgs((args) => {
    const [type, , children] = args;
    if (type === Fragment && Array.isArray(children)) {
      for (const child of children) {
        if (child == null || typeof child === 'boolean') {
          throw new Error('A Fragment has an empty child. Omit the child or use a comment vnode.');
        }
      }
    }
    return args;
  });
  return () => transformVNodeArgs();
}
