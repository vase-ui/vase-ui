import { globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';

const DIST = fileURLToPath(new URL('node_modules/@vase-ui/vue/dist/', import.meta.url));

const { Null, StringLike, NumberLike, BooleanLike, Undefined, Void } = ts.TypeFlags;

/** One value of each member of a type. A type parameter counts as its constraint. */
function valuesOf(checker, declared) {
  const type = checker.getBaseConstraintOfType(declared) ?? declared;
  if (type.isUnion()) return type.types.flatMap((member) => valuesOf(checker, member));
  if (type.flags & (Undefined | Void)) return [];
  if (type.flags & Null) return [null];
  if (type.flags & StringLike) return ['text'];
  if (type.flags & NumberLike) return [1];
  if (type.flags & BooleanLike) return [true];
  if (checker.isArrayType(type) || checker.isTupleType(type)) return [[]];
  const isFunction =
    type.getCallSignatures().length > 0 || type.getConstructSignatures().length > 0;
  return [isFunction ? () => {} : {}];
}

/** Each part of a module and of its namespaces, as its name, its value and its declared type. */
function* partsOf(checker, module, symbol, path = []) {
  const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  if (module.setup) {
    yield { name: path.join('.'), part: module, type: checker.getTypeOfSymbol(target) };
  } else if (target.flags & ts.SymbolFlags.Module) {
    for (const member of checker.getExportsOfModule(target)) {
      if (module[member.name]) {
        yield* partsOf(checker, module[member.name], member, [...path, member.name]);
      }
    }
  }
}

/** The declared type of the props. A generic part is a function, and its props are the first parameter. */
function propsTypeOf(checker, type) {
  const [call] = type.getCallSignatures();
  const props = call
    ? call.parameters[0]
    : type.getConstructSignatures()[0].getReturnType().getProperty('$props');
  return checker.getTypeOfSymbol(props);
}

/** The warnings of Vue for one value of each member of the declared type of each prop of `dist`. */
export async function propTypeWarnings() {
  const entries = globSync('*/index.d.ts', { cwd: DIST });
  const program = ts.createProgram(
    entries.map((entry) => DIST + entry),
    {
      lib: ['lib.es2024.d.ts', 'lib.dom.d.ts'],
      module: ts.ModuleKind.Preserve,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      strict: true,
      skipLibCheck: true,
      types: [],
    },
  );
  const checker = program.getTypeChecker();
  const parts = new Map();
  for (const entry of entries) {
    const module = await import(DIST + entry.replace('.d.ts', '.js'));
    const symbol = checker.getSymbolAtLocation(program.getSourceFile(DIST + entry));
    for (const { name, part, type } of partsOf(checker, module, symbol)) {
      if (!parts.has(part)) parts.set(part, { name, props: propsTypeOf(checker, type) });
    }
  }
  const warnings = [];
  for (const [part, { name, props }] of parts) {
    for (const key of Object.keys(part.props ?? {})) {
      for (const value of valuesOf(checker, checker.getTypeOfSymbol(props.getProperty(key)))) {
        const app = createSSRApp({ props: part.props, render: () => null }, { [key]: value });
        app.config.warnHandler = (message) => warnings.push(`${name}: ${message.trim()}`);
        await renderToString(app);
      }
    }
  }
  console.log(`  prop types: ${parts.size} parts`);
  return warnings;
}
