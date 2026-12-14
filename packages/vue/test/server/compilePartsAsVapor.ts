import { resolve } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import { vaporFiles, vaporSource } from '../../scripts/vapor.ts';

const src = normalizePath(resolve(import.meta.dirname, '../../src'));

export function compilePartsAsVapor(): Plugin {
  const files = new Set(vaporFiles(src));
  return {
    name: 'vase-ui:compile-parts-as-vapor',
    enforce: 'pre',
    // Test jobs have no dist. Use the sources of both targets of the package import.
    resolveId(id, _importer, options) {
      if (!id.startsWith('#prehydration/')) return null;
      const folder = id.slice('#prehydration/'.length);
      return resolve(
        src,
        options.ssr ? `${folder}/prehydrationScript.min.ts` : 'common/prehydrationScript.stub.ts',
      );
    },
    transform(code, id) {
      if (!id.startsWith(src + '/')) return null;
      const file = id.slice(src.length + 1);
      if (!files.has(file)) return null;
      const source = vaporSource(code, file);
      return source === code ? null : { code: source, map: null };
    },
  };
}
