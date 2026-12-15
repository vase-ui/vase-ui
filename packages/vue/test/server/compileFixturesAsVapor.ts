import type { Plugin } from 'vite';

/**
 * Compiles the fixtures of a Vapor app in Vapor mode. The option `features.vapor` of plugin-vue
 * does not fit: plugin-vue keeps each compiled script for a parsed source, so a project would get
 * the script that another project compiled from the same source.
 */
export function compileFixturesAsVapor(): Plugin {
  return {
    name: 'vapor-fixtures',
    enforce: 'pre',
    transform(code, id) {
      return /\/test\/fixtures\/\w+\.vue$/.test(id) ||
        /\/docs\/(demos|examples)\/.*\.vue$/.test(id) ||
        /\/docs\/\.vitepress\/components\/Demo(Frame|Source)\.vue$/.test(id)
        ? code.replace(/<script\b[^>]*\bsetup\b(?! vapor)/, (tag) => `${tag} vapor`)
        : undefined;
    },
  };
}
