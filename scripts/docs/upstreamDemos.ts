import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { format, resolveConfig } from 'prettier';
import ts from 'typescript';
import type { FamilyFile } from '../parity/parityFiles.ts';
import { DOCS_FOLDER_PREFIX, toVaseName, VASE_SOURCE_ROOT } from '../parity/paths.ts';
import {
  extractCommand,
  familyFile,
  ownFile,
  readParityFiles,
  REPOSITORY_ROOT,
} from '../parity/repository.ts';
import type { FamilyFiles } from '../parity/repository.ts';
import { listFiles, readFileAt, resolveCommit } from '../parity/upstreamClone.ts';
import type { DemoFile } from './demoClasses.ts';
import { baseUiVariantsDiffer, compareVueVariants } from './demoVariants.ts';
import type { VariantDifference } from './demoVariants.ts';
import { listFamilyPages } from './familyPages.ts';
import { docsFolderGlobs } from './upstreamDocs.ts';

// A demo of Base UI has one folder for each variant.
const CSS_MODULES_FOLDER = 'css-modules';
const TAILWIND_FOLDER = 'tailwind';

// The Forms page teaches VeeValidate with the demo that uses React Hook Form upstream.
const VUE_DEMO_NAMES = new Map([['handbook-forms/react-hook-form', 'vee-validate']]);

/** The demos of Base UI that Vase UI does not have. The record leaves them out. */
const DEMOS_NOT_PORTED = new Set([
  // The filter of `Select` is a preview, whose API can change.
  'select/filter',
]);

/** The demos of Vase UI's own in a family of Base UI. */
const OWN_DEMOS = new Set([
  // Base UI shows the filter of `Select`, a preview, for a select with a search field.
  'combobox/input-inside-popup',
]);

const ENTRY_POINT_IMPORT = /^@base-ui\/react\/([^/]+)$/;

/** The variant folder at the start of a path from the folder of a family, such as `hero/tailwind`. */
const VARIANT_FOLDER_PATH = /^[^/]+\/(?:css-modules|tailwind)(?=\/)/;

export interface DemoRecord {
  commit: string;
  /** The folder of Base UI that holds the demos of the family. */
  upstream: string;
  /** The SHA-256 of each upstream file, by its path from `upstream`. */
  files: Record<string, string>;
  /**
   * The entry points of Base UI that a demo imports besides its family, such as `toggle`, by the
   * folder of the demo. A demo that imports no other entry point has no row.
   */
  entryPoints?: Record<string, string[]>;
  /**
   * The sorted names of the demos whose two variants differ in more than their classes and their
   * text. A record with no such demo has no key.
   */
  differentVariants?: string[];
}

export interface UpstreamDemos {
  record: DemoRecord;
  /** The text of each recorded style sheet, by its path from `upstream`. */
  styles: Map<string, string>;
}

export interface DemoFamily {
  name: string;
  /**
   * Whether the family is a component of Vase UI's own. Such a family has no family file and no
   * record, and its demos are not demos of Base UI.
   */
  own: boolean;
  /** The `matchedCommit` of the family file, or `undefined` when the family has no family file. */
  matchedCommit: string | undefined;
  /** The record of the family, or `undefined` when `docs/demos/<family>/upstream.json` does not exist. */
  record: DemoRecord | undefined;
  /** The path of each file under `docs/demos/<family>`, from that folder. */
  files: ReadonlySet<string>;
  /**
   * The first difference between the two Vue variants of each demo that has both, by the name of its
   * Vue folder.
   */
  vueVariants: Map<string, VariantDifference>;
}

function demosFolder(name: string): string {
  return `docs/demos/${name}`;
}

function recordPath(name: string): string {
  return `${demosFolder(name)}/upstream.json`;
}

function command(name: string): string {
  return `pnpm docs:demos --upstream <path> ${name}`;
}

function sha256(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

function upstreamDemosFolder(name: string, family: FamilyFile): string {
  const glob = family.upstreamPaths.find(
    (path) => path.startsWith(DOCS_FOLDER_PREFIX) && path.endsWith('/**'),
  );
  if (glob === undefined) {
    throw new Error(
      `${familyFile(name)}: "upstreamPaths" has no docs folder. Add the glob ${docsFolderGlobs(name)}. Then run \`${extractCommand(name)}\`.`,
    );
  }
  return `${glob.slice(0, -'/**'.length)}/demos`;
}

/** The names of the entry points of Base UI that the file imports, other than the entry point `own`. */
function importedEntryPoints(text: string, own: string): string[] {
  return ts.preProcessFile(text, true, true).importedFiles.flatMap(({ fileName }) => {
    const name = ENTRY_POINT_IMPORT.exec(fileName)?.[1];
    return name === undefined || name === own ? [] : [name];
  });
}

function sortedUnique(names: string[]): string[] {
  return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'en'));
}

function vueDemoPath(family: string, upstreamPath: string): string {
  const [demo, ...rest] = upstreamPath.split('/');
  return toVaseName([VUE_DEMO_NAMES.get(`${family}/${demo}`) ?? demo, ...rest].join('/'));
}

/**
 * Reads the demo files of a family from the file list of Base UI at the matched commit of the family.
 * The record also names the other entry points that each demo imports and the demos whose two
 * variants differ in more than their classes and their text.
 */
export function readUpstreamDemos(
  name: string,
  family: FamilyFile,
  upstreamFiles: string[],
  readFile: (path: string) => string,
): UpstreamDemos {
  const upstream = upstreamDemosFolder(name, family);
  const files: Record<string, string> = {};
  const styles = new Map<string, string>();
  const imported = new Map<string, string[]>();
  const sources = new Map<string, string>();
  for (const path of upstreamFiles) {
    if (!path.startsWith(`${upstream}/`)) {
      continue;
    }
    const local = path.slice(upstream.length + 1);
    // `<demo>/index.ts` makes the demo with the docs code of Base UI.
    // The page of Vase UI does not use it.
    if (/^[^/]+\/index\.ts$/.test(local)) {
      continue;
    }
    if (DEMOS_NOT_PORTED.has(`${name}/${local.split('/')[0]}`)) {
      continue;
    }
    const text = readFile(path);
    files[local] = sha256(text);
    if (local.endsWith('.css')) {
      styles.set(local, text);
    } else if (/\.tsx?$/.test(local)) {
      sources.set(local, text);
      if (local.includes('/')) {
        const demo = local.slice(0, local.indexOf('/'));
        imported.set(demo, [...(imported.get(demo) ?? []), ...importedEntryPoints(text, name)]);
      }
    }
  }
  const entryPoints = Object.fromEntries(
    [...imported]
      .filter(([, names]) => names.length > 0)
      .map(([demo, names]): [string, string[]] => [demo, sortedUnique(names)])
      .sort(([a], [b]) => a.localeCompare(b, 'en')),
  );
  const differentVariants = readDifferentVariants(sources);
  return {
    record: {
      commit: family.matchedCommit,
      upstream,
      files,
      ...(Object.keys(entryPoints).length > 0 ? { entryPoints } : {}),
      ...(differentVariants.length > 0 ? { differentVariants } : {}),
    },
    styles,
  };
}

/** The names of the demos that have the two variants and whose variants differ in more than classes and text. */
function readDifferentVariants(sources: Map<string, string>): string[] {
  const variantFiles = (demo: string, variant: string): DemoFile[] =>
    [...sources].flatMap(([local, text]) =>
      local.startsWith(`${demo}/${variant}/`)
        ? [{ name: local.slice(`${demo}/${variant}/`.length), text }]
        : [],
    );
  return [...sources.keys()]
    .flatMap((local) => {
      const [demo, variant, file, ...deeper] = local.split('/');
      return variant === TAILWIND_FOLDER && file === 'index.tsx' && deeper.length === 0
        ? [demo]
        : [];
    })
    .filter((demo) => sources.has(`${demo}/${CSS_MODULES_FOLDER}/index.tsx`))
    .filter((demo) =>
      baseUiVariantsDiffer(
        variantFiles(demo, CSS_MODULES_FOLDER),
        variantFiles(demo, TAILWIND_FOLDER),
      ),
    )
    .toSorted();
}

/** The record and the style sheets of a fresh read, by their path from the repository root. */
export async function expectedFiles(
  name: string,
  demos: UpstreamDemos,
): Promise<Map<string, string>> {
  // Prettier sets the line breaks of the arrays. The record then passes `prettier --check`.
  const record = await format(JSON.stringify(demos.record, null, 2), {
    ...(await resolveConfig(join(REPOSITORY_ROOT, recordPath(name)))),
    parser: 'json',
  });
  return new Map([
    [recordPath(name), record],
    ...[...demos.styles].map(([path, text]): [string, string] => [
      `${demosFolder(name)}/${vueDemoPath(name, path)}`,
      text,
    ]),
  ]);
}

/**
 * The files of `expectedFiles` that the command writes: each of them, but no style sheet that
 * exists below `root`. A demo has the style of Vase UI, so its style sheet keeps its text.
 */
export function filesToWrite(root: string, files: ReadonlyMap<string, string>): [string, string][] {
  return [...files].filter(([path]) => !path.endsWith('.css') || !existsSync(join(root, path)));
}

/**
 * Checks the demo files of each family against its record: each demo of Base UI has its Vue file
 * and its style sheets, and Vase UI has no other demo of the family. It also checks the two
 * variants of each Vue demo. A demo of Vase UI's own has no record, so the check reads only its two
 * variants. Each problem says what to do. `entryPoints` holds the names of the entry points that
 * Vase UI has. A demo with no Vue file waits while an entry point that it imports is not among them.
 */
export function checkDemos(families: DemoFamily[], entryPoints: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  for (const family of families) {
    const { name, own, matchedCommit, record } = family;
    const folder = demosFolder(name);
    const isOwnDemo = (path: string) => own || OWN_DEMOS.has(`${name}/${path.split('/')[0]}`);
    problems.push(
      ...checkOwnDemos(folder, new Set([...family.files].filter(isOwnDemo)), family.vueVariants),
    );
    if (own) {
      continue;
    }
    const files = new Set([...family.files].filter((path) => !isOwnDemo(path)));
    const vueVariants = [...family.vueVariants].filter(([demo]) => !isOwnDemo(demo));
    const rerun = `Run \`${command(name)}\`.`;
    if (matchedCommit === undefined) {
      problems.push(
        `${familyFile(name)} does not exist, but ${name} has a page or a demo folder. Add the family file. For a component that Base UI does not have, add ${ownFile(name)}.`,
      );
      if (record === undefined) {
        continue;
      }
    } else if (record === undefined) {
      problems.push(`${recordPath(name)} does not exist. ${rerun}`);
      continue;
    } else if (record.commit !== matchedCommit) {
      problems.push(
        `${recordPath(name)}: the record was read at commit ${record.commit}, but matchedCommit of ${name} is ${matchedCommit}. ${rerun}`,
      );
    }
    const styles = new Set(
      Object.keys(record.files)
        .filter((path) => path.endsWith('.css'))
        .map((path) => vueDemoPath(name, path)),
    );
    for (const path of styles) {
      if (!files.has(path)) {
        problems.push(`${folder}/${path} does not exist. ${rerun}`);
      }
    }
    for (const path of [...files].filter((file) => file.endsWith('.css'))) {
      if (!styles.has(path)) {
        problems.push(
          `${folder}/${path} is not in ${recordPath(name)}. Base UI has no such style sheet. Delete the file.`,
        );
      }
    }
    const imports = new Map(Object.entries(record.entryPoints ?? {}));
    for (const path of Object.keys(record.files)) {
      const match = /^(.+)\/(css-modules|tailwind)\/index\.tsx$/.exec(path);
      if (match === null) {
        continue;
      }
      const [, demo, variant] = match;
      const vueFile = `${vueDemoPath(name, demo)}/${variant}/index.vue`;
      const waits = imports.get(demo)?.some((entryPoint) => !entryPoints.has(entryPoint));
      if (!files.has(vueFile) && !waits) {
        const kind = variant === TAILWIND_FOLDER ? 'Tailwind demo' : 'demo';
        problems.push(
          `${folder}/${vueFile} does not exist. Base UI has the ${kind} ${demo}. Port it.`,
        );
      }
    }
    const variantFolders = (paths: Iterable<string>): Set<string> =>
      new Set([...paths].flatMap((path) => VARIANT_FOLDER_PATH.exec(path)?.[0] ?? []));
    const recordedFolders = new Set(
      [...variantFolders(Object.keys(record.files))].map((path) => vueDemoPath(name, path)),
    );
    for (const vueFolder of variantFolders(files)) {
      if (!recordedFolders.has(vueFolder)) {
        const kind = vueFolder.endsWith(TAILWIND_FOLDER) ? 'Tailwind demo' : 'demo';
        problems.push(
          `${folder}/${vueFolder} is not in ${recordPath(name)}. ${rerun} When the record still lacks the folder, Base UI has no such ${kind}. Delete the folder.`,
        );
      }
    }
    const differentVariants = new Set(
      record.differentVariants?.map((demo) => vueDemoPath(name, demo)),
    );
    for (const [vueDemo, { form, text }] of vueVariants) {
      const differs = differentVariants.has(vueDemo);
      if (!differs && form !== undefined) {
        problems.push(
          `${folder}/${vueDemo}: the Tailwind demo differs from the CSS-module demo in more than its classes, and the two Base UI files do not. ${form}. Make the two demos equal apart from the classes.`,
        );
      } else if (differs && text !== undefined) {
        problems.push(
          `${folder}/${vueDemo}: the Tailwind demo has other texts than the CSS-module demo. ${text}. Give the Tailwind demo the texts of the CSS-module demo.`,
        );
      }
    }
  }
  return problems;
}

/**
 * The problems of the demos of Vase UI's own. Each demo has the two variants, and
 * the variants differ only in their classes.
 */
function checkOwnDemos(
  folder: string,
  files: ReadonlySet<string>,
  vueVariants: ReadonlyMap<string, VariantDifference>,
): string[] {
  const demos = new Set(
    [...files].flatMap(
      (path) => /^([^/]+)\/(?:css-modules|tailwind)\/index\.vue$/.exec(path)?.[1] ?? [],
    ),
  );
  return [...demos].toSorted().flatMap((demo) => {
    for (const [variant, kind] of [
      [CSS_MODULES_FOLDER, 'CSS-module'],
      [TAILWIND_FOLDER, 'Tailwind'],
    ] as const) {
      if (!files.has(`${demo}/${variant}/index.vue`)) {
        return [
          `${folder}/${demo}/${variant}/index.vue does not exist. A demo of Vase UI's own has the two variants. Add the ${kind} demo.`,
        ];
      }
    }
    const form = vueVariants.get(demo)?.form;
    return form === undefined
      ? []
      : [
          `${folder}/${demo}: the Tailwind demo differs from the CSS-module demo in more than its classes. ${form}. Make the two demos equal apart from the classes.`,
        ];
  });
}

function listFolderFiles(folder: string): Set<string> {
  return new Set(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((item) => item.isFile())
      .map((item) => join(item.parentPath, item.name).slice(folder.length + 1)),
  );
}

/** The names that have a family page or a folder in `docs/demos`. */
function demoFolderNames(root: string): string[] {
  const demos = join(root, 'docs/demos');
  const folders = existsSync(demos)
    ? readdirSync(demos, { withFileTypes: true })
        .filter((item) => item.isDirectory())
        .map((item) => item.name)
    : [];
  const pages = listFamilyPages(join(root, 'docs')).map(({ family }) => family);
  return [...new Set([...pages, ...folders])].sort((a, b) => a.localeCompare(b, 'en'));
}

/**
 * The families whose demos are demos of Base UI: each name that has a family page or a folder in
 * `docs/demos`, without the components that Base UI does not have. `ownComponents` holds the names
 * of these components. The command writes a record for each family of the list.
 */
export function demoFamilyNames(root: string, ownComponents: ReadonlySet<string>): string[] {
  return demoFolderNames(root).filter((name) => !ownComponents.has(name));
}

/** The names of the entry points of Vase UI: the folders of the source that have an `index.ts`. */
export function loadEntryPoints(root: string): Set<string> {
  const source = join(root, VASE_SOURCE_ROOT);
  return new Set(
    readdirSync(source, { withFileTypes: true })
      .filter((item) => item.isDirectory() && existsSync(join(source, item.name, 'index.ts')))
      .map((item) => item.name),
  );
}

function readFamilyFiles(root: string): {
  families: FamilyFiles[];
  ownComponents: ReadonlySet<string>;
} {
  const { families, ownComponents, problems } = readParityFiles(root, { readExtracts: false });
  if (problems.length > 0) {
    throw new Error(`${problems.join('\n')}\nCorrect these files first.`);
  }
  return { families, ownComponents: new Set(ownComponents.map(({ name }) => name)) };
}

function readRecord(name: string, file: string): DemoRecord {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(
      `${recordPath(name)}: ${error instanceof Error ? error.message : String(error)}. Run \`${command(name)}\`.`,
      { cause: error },
    );
  }
}

/** The `.vue` and `.ts` files of a folder, with no file of a subfolder, in the sequence of their names. */
function readDemoFiles(directory: string): DemoFile[] {
  return existsSync(directory)
    ? readdirSync(directory)
        .filter((file) => /\.(?:vue|ts)$/.test(file))
        .toSorted()
        .map((file) => ({ name: file, text: readFileSync(join(directory, file), 'utf8') }))
    : [];
}

/** The first difference between the two variants of each demo that has a Vue file for both. */
function readVueVariants(folder: string): Map<string, VariantDifference> {
  if (!existsSync(folder)) {
    return new Map();
  }
  return new Map(
    readdirSync(folder, { withFileTypes: true }).flatMap((item): [string, VariantDifference][] => {
      const cssModules = join(folder, item.name, CSS_MODULES_FOLDER);
      const tailwind = join(folder, item.name, TAILWIND_FOLDER);
      return item.isDirectory() &&
        existsSync(join(cssModules, 'index.vue')) &&
        existsSync(join(tailwind, 'index.vue'))
        ? [[item.name, compareVueVariants(readDemoFiles(cssModules), readDemoFiles(tailwind))]]
        : [];
    }),
  );
}

/**
 * The families that have a family page or a folder in `docs/demos`, the components of Vase UI's own
 * included, so `checkDemos` leaves none of them out.
 */
export function loadDemoFamilies(root: string): DemoFamily[] {
  const { families, ownComponents } = readFamilyFiles(root);
  return demoFolderNames(root).map((name) => {
    const own = ownComponents.has(name);
    const folder = join(root, demosFolder(name));
    const recordFile = join(root, recordPath(name));
    const record = !own && existsSync(recordFile) ? readRecord(name, recordFile) : undefined;
    return {
      name,
      own,
      matchedCommit: families.find((item) => item.name === name)?.family?.matchedCommit,
      record,
      files: existsSync(folder) ? listFolderFiles(folder) : new Set<string>(),
      vueVariants: readVueVariants(folder),
    };
  });
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { upstream: { type: 'string' }, check: { type: 'boolean' } },
  });
  if (values.upstream === undefined) {
    throw new Error('Pass --upstream <path>, the path of a local clone of Base UI.');
  }
  const clone = resolve(values.upstream);
  const { families, ownComponents } = readFamilyFiles(REPOSITORY_ROOT);
  const names =
    positionals.length > 0 ? positionals : demoFamilyNames(REPOSITORY_ROOT, ownComponents);
  for (const name of names) {
    const family = families.find((item) => item.name === name)?.family;
    if (!family) {
      throw new Error(`There is no family file ${familyFile(name)}.`);
    }
    const commit = resolveCommit(clone, family.matchedCommit);
    const demos = readUpstreamDemos(name, family, listFiles(clone, commit), (path) =>
      readFileAt(clone, commit, path),
    );
    for (const [path, text] of filesToWrite(REPOSITORY_ROOT, await expectedFiles(name, demos))) {
      const file = join(REPOSITORY_ROOT, path);
      if (!values.check) {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, text);
        console.log(`Wrote ${path}.`);
      } else if (!existsSync(file)) {
        console.error(`${path} does not exist. Run \`${command(name)}\`.`);
        process.exitCode = 1;
      } else if (readFileSync(file, 'utf8') !== text) {
        console.error(`${path} differs from a fresh read of Base UI. Run \`${command(name)}\`.`);
        process.exitCode = 1;
      }
    }
  }
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
