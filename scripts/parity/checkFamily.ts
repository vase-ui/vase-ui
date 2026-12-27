import { labelOf, targetOf } from './parityFiles.ts';
import type { ExceptionKind, FamilyExtract, FamilyFile } from './parityFiles.ts';
import { counterparts, isTestFile, isTypeTestFile } from './paths.ts';
import type { VaseFiles } from './paths.ts';
import { extractCommand } from './repository.ts';

export type FileTally = Record<'total' | 'ported' | ExceptionKind, number>;

export interface FamilySummary {
  name: string;
  sources: FileTally;
  testFiles: FileTally;
  typeTests: FileTally;
}

export interface FamilyResult {
  problems: string[];
  summary: FamilySummary;
}

/** Checks each file of the extract for its counterpart or its exception row. `checkSurface` checks the entries. */
export function checkFamily(
  name: string,
  family: FamilyFile,
  extract: FamilyExtract,
  files: VaseFiles,
): FamilyResult {
  const problems: string[] = [];
  const problem = (message: string): void => {
    problems.push(`${name}: ${message}`);
  };
  const rows = new Map(
    family.exceptions.flatMap((row, index) => {
      const target = targetOf(row);
      return target?.type === 'file'
        ? [[row.upstream, { row, where: `exceptions[${index}] (${labelOf(target)})` }]]
        : [];
    }),
  );

  const checkFileList = (paths: string[], noun: string): FileTally => {
    const tally = { total: paths.length, ported: 0, replaced: 0, 'not-applicable': 0 };
    for (const path of paths) {
      const found = rows.get(path);
      const ports = counterparts(path, files);
      if (ports.length > 0) {
        tally.ported += 1;
        // A "replaced" row of a ported test file says what the tests of Vase UI do in another way.
        if (found?.row.kind === 'not-applicable') {
          problem(
            `stale row ${found.where}: Vase UI has the counterpart ${ports.join(', ')}. Remove the row.`,
          );
        }
      } else if (found) {
        tally[found.row.kind] += 1;
      } else {
        problem(
          `uncovered ${noun} ${path}: Vase UI has no counterpart. Port the file, or add an exception row.`,
        );
      }
    }
    return tally;
  };
  const summary: FamilySummary = {
    name,
    sources: checkFileList(extract.sources, 'source file'),
    testFiles: checkFileList(extract.testFiles, 'test file'),
    typeTests: checkFileList(extract.typeTests, 'type test'),
  };

  const upstreamFiles = new Set([...extract.sources, ...extract.testFiles, ...extract.typeTests]);
  for (const [path, { row, where }] of rows) {
    if (!upstreamFiles.has(path)) {
      problem(
        `stale row ${where}: the extract has nothing that the row names. Remove the row, or run \`${extractCommand(name)}\` if the family paths changed.`,
      );
    } else if (
      row.test !== undefined &&
      !(files.paths.has(row.test) && (isTestFile(row.test) || isTypeTestFile(row.test)))
    ) {
      problem(
        `row ${where}: the "test" file ${row.test} is not a test file under packages/vue/src or packages/vue/test. Correct the path.`,
      );
    }
  }

  return { problems, summary };
}
