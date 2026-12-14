import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { vaporSfc } from '../../scripts/vapor.ts';

const SRC = `${resolve(import.meta.dirname, '../../src')}/`;
const TEST_OR_TYPE_TEST = /\.(?:test|spec)\.vue$/;

/**
 * Compiles each part SFC as a Vapor component. Adds `vapor` to its `<script setup>` below `src`,
 * except for test and type-test SFCs.
 */
export function compilePartsAsVapor(): Plugin {
  return {
    name: 'vase-ui:compile-parts-as-vapor',
    enforce: 'pre',
    // Test jobs have no dist. Use the sources of both targets of the package import.
    resolveId(id, _importer, options) {
      if (!id.startsWith('#prehydration/')) return null;
      const folder = id.slice('#prehydration/'.length);
      return resolve(
        SRC,
        options.ssr ? `${folder}/prehydrationScript.min.ts` : 'common/prehydrationScript.stub.ts',
      );
    },
    transform(code, id) {
      if (!id.startsWith(SRC) || !id.endsWith('.vue') || TEST_OR_TYPE_TEST.test(id)) {
        return null;
      }
      return { code: vaporSfc(code, id.slice(SRC.length)), map: null };
    },
  };
}
