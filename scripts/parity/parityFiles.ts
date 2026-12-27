import { basename } from 'node:path';
import { HEADING_BADGES } from './headingBadge.ts';
import type { HeadingBadge } from './headingBadge.ts';
import { isTestFile, isTypeTestFile, UPSTREAM_ROOTS } from './paths.ts';
import type { SurfaceFile } from './typesMd.ts';
import {
  array,
  boolean,
  nonEmptyString,
  nullable,
  object,
  oneOf,
  pattern,
  problemsOf,
  record,
  string,
  withRule,
} from './validate.ts';
import type { Check, Report } from './validate.ts';

export type ExceptionKind = 'replaced' | 'not-applicable';
export type ComponentMemberKind = 'prop' | 'emit' | 'slot' | 'exposed';
export type MemberKind = ComponentMemberKind | 'changeEventReason' | 'stateField' | 'constant';

export interface ExceptionRow {
  upstream: string;
  entry?: string;
  prop?: string;
  kind: ExceptionKind;
  test?: string;
  reason: string;
}

export interface SurfaceAddition {
  entry: string;
  prop?: string;
  emit?: string;
  slot?: string;
  exposed?: string;
  /** A change reason that the `ChangeEventReason` type of the part has and Base UI lacks. */
  changeEventReason?: string;
  /** A field that the state type of the part has and Base UI lacks. */
  stateField?: string;
  /** A constant that the export `entry` has and Base UI lacks. */
  constant?: string;
  /**
   * The `prop` is a native attribute of the element, such as `id` or `disabled`. A developer gives
   * it to the Base UI part in the same way, so the docs page does not list the row.
   */
  nativeAttribute?: true;
  reason: string;
}

/** A function whose return type is not the type that Base UI documents. `returns` is the Vase UI type, as the check prints it. */
export interface ReturnTypeDifference {
  entry: string;
  returns: string;
  reason: string;
}

export interface Relocation {
  upstream: string;
  relation: 'merged-into' | 'inlined-into' | 'moved-test';
  destination: string;
  member?: string;
  behavior?: string;
  witness: string;
  additional?: { destination: string; member: string }[];
}

export interface FamilyFile {
  upstreamPaths: string[];
  matchedCommit: string;
  relocations?: Relocation[];
  exceptions: ExceptionRow[];
  surfaceAdditions: SurfaceAddition[];
  returnTypeDifferences: ReturnTypeDifference[];
  notApplicableCommits: { sha: string; reason: string }[];
}

/** The record of a component that Base UI does not have. `parts`, `functions` and `types` are what the API reference shows, in their sequence. */
export interface OwnComponent {
  /** Links to the standards that the behavior follows. */
  standard: string[];
  /** Why Vase UI has the component. */
  reason: string;
  /** The titles of the parts, such as `Root`. A utility has none. */
  parts?: string[];
  /** The titles of the functions and classes, such as `createHandle`. */
  functions?: string[];
  /** The paths of the types, such as `Calendar.Root.View`. */
  types?: string[];
}

export interface UpstreamCommit {
  sha: string;
  date: string;
  subject: string;
  paths: string[];
}

export interface UpstreamFile {
  commit: string;
  describe: string;
  release: string;
  /** The names of the Base UI components: the folders of the components docs of Base UI that have a page. */
  components: string[];
  commits: UpstreamCommit[];
}

export interface FamilyExtract {
  commit: string;
  upstreamPaths: string[];
  sources: string[];
  testFiles: string[];
  typeTests: string[];
  surface: SurfaceFile[];
  /**
   * The `<Types…>` tags of each `page.mdx`, as upstream writes them, in the sequence of the page.
   * `referenceBadges` has the badge of the heading above a tag, by the tag. A page with no badge
   * has no such key.
   */
  pages: {
    file: string;
    referenceTags: string[];
    referenceBadges?: Record<string, HeadingBadge>;
  }[];
}

export interface BetterRow {
  id: string;
  evidence: string[];
  behavior: string;
  dueWith: string;
  /**
   * The families whose docs page shows the row, beside the page of the family that `dueWith` is in.
   * An empty list names no page. A row whose `dueWith` is in no family with a page needs the key.
   */
  families?: string[];
}

export type Target =
  | { type: 'file'; upstream: string }
  | { type: 'entry'; upstream: string; entry: string }
  | { type: 'prop'; upstream: string; entry: string; prop: string };

const KINDS: ExceptionKind[] = ['replaced', 'not-applicable'];
export const COMPONENT_MEMBER_KINDS: ComponentMemberKind[] = ['prop', 'emit', 'slot', 'exposed'];
export const MEMBER_KINDS: MemberKind[] = [
  ...COMPONENT_MEMBER_KINDS,
  'changeEventReason',
  'stateField',
  'constant',
];

export const FAMILY_NAME = /^[a-z][a-z0-9-]*$/;

/** The thing that an exception row names, or `undefined` when its keys do not fit together. */
export function targetOf({ upstream, entry, prop }: ExceptionRow): Target | undefined {
  if (entry === undefined) {
    return prop === undefined ? { type: 'file', upstream } : undefined;
  }
  return prop === undefined
    ? { type: 'entry', upstream, entry }
    : { type: 'prop', upstream, entry, prop };
}

function isSourceFileTarget(target: Target): boolean {
  return target.type === 'file' && !isTestFile(target.upstream) && !isTypeTestFile(target.upstream);
}

function nounOf(target: Target): string {
  switch (target.type) {
    case 'file':
      if (isTestFile(target.upstream)) {
        return 'a test';
      }
      return isTypeTestFile(target.upstream) ? 'a type test' : 'a source file';
    case 'entry':
      return 'an entry';
    case 'prop':
      return 'a prop row';
  }
}

function allowedKinds(target: Target): ExceptionKind[] {
  return target.type === 'file' && !isSourceFileTarget(target) ? KINDS : ['not-applicable'];
}

export function labelOf(target: Target): string {
  switch (target.type) {
    case 'file':
      return target.upstream;
    case 'entry':
      return `${target.upstream}, entry "${target.entry}"`;
    case 'prop':
      return `${target.upstream}, entry "${target.entry}", prop "${target.prop}"`;
  }
}

export function targetKey(row: ExceptionRow): string {
  return JSON.stringify([row.upstream, row.entry, row.prop]);
}

function memberKeysOf(row: SurfaceAddition): MemberKind[] {
  return MEMBER_KINDS.filter((kind) => row[kind] !== undefined);
}

export function memberOf(row: SurfaceAddition): { kind: MemberKind; name: string } {
  const kind = memberKeysOf(row)[0];
  return { kind, name: row[kind] as string };
}

const sha = pattern(/^[0-9a-f]{40}$/, '40 hexadecimal digits');
// `counterparts` finds a folder by a path with no "/" at its end. A row with a "/" there is never due and never stale.
const upstreamRootPath = pattern(
  new RegExp(`^(?:${UPSTREAM_ROOTS.join('|')}).*[^/]$`),
  `a path that starts with ${UPSTREAM_ROOTS.join(', ')} and has no "/" at its end`,
);
const link = pattern(/^https:\/\/\S+$/, 'a link that starts with https://');
const strings = array(string);

function checkExceptionRow(row: ExceptionRow, place: string, report: Report): void {
  const target = targetOf(row);
  if (!target) {
    report(
      place,
      'has keys that do not name one thing. Give "upstream" with one of these: nothing, "entry", or "entry" and "prop".',
    );
    return;
  }
  const noun = nounOf(target);
  const allowed = allowedKinds(target);
  if (!allowed.includes(row.kind)) {
    report(
      place,
      `a row that names ${noun} cannot have the kind "${row.kind}". Use ${allowed.map((kind) => `"${kind}"`).join(', ')}.`,
    );
  }
  if (row.kind === 'replaced') {
    if (row.test === undefined) {
      report(place, 'a "replaced" row needs "test".');
    }
  } else if (row.test !== undefined) {
    report(place, 'only a "replaced" row has "test".');
  }
}

function checkDuplicates<T>(
  rows: T[],
  keyOf: (row: T) => string,
  place: string,
  report: Report,
): void {
  const firstIndex = new Map<string, number>();
  rows.forEach((row, index) => {
    const key = keyOf(row);
    const first = firstIndex.get(key);
    if (first === undefined) {
      firstIndex.set(key, index);
    } else {
      report(`${place}[${index}]`, `names the same thing as ${place}[${first}]. Keep one row.`);
    }
  });
}

const exceptionRow = withRule<ExceptionRow>(
  object(
    {
      upstream: nonEmptyString,
      entry: nonEmptyString,
      prop: nonEmptyString,
      kind: oneOf(...KINDS),
      test: nonEmptyString,
      reason: nonEmptyString,
    },
    ['entry', 'prop', 'test'],
  ),
  checkExceptionRow,
);

const onlyTrue: Check = (value, place, report) => {
  if (value !== true) {
    report(place, 'must be true. Leave the key out for a prop that is not a native attribute.');
  }
};

const surfaceAddition = withRule<SurfaceAddition>(
  object(
    {
      entry: nonEmptyString,
      prop: nonEmptyString,
      emit: nonEmptyString,
      slot: nonEmptyString,
      exposed: nonEmptyString,
      changeEventReason: nonEmptyString,
      stateField: nonEmptyString,
      constant: nonEmptyString,
      nativeAttribute: onlyTrue,
      reason: nonEmptyString,
    },
    [...MEMBER_KINDS, 'nativeAttribute'],
  ),
  (row, place, report) => {
    if (memberKeysOf(row).length !== 1) {
      report(
        place,
        'names one member. Give exactly one of "prop", "emit", "slot", "exposed", "changeEventReason", "stateField" and "constant".',
      );
    }
    if (row.nativeAttribute && row.prop === undefined) {
      report(place, 'only a row with "prop" has "nativeAttribute".');
    }
  },
);

const returnTypeDifference = object({
  entry: nonEmptyString,
  returns: nonEmptyString,
  reason: nonEmptyString,
});

const relocation = withRule<Relocation>(
  object(
    {
      upstream: upstreamRootPath,
      relation: oneOf('merged-into', 'inlined-into', 'moved-test'),
      destination: nonEmptyString,
      member: nonEmptyString,
      behavior: nonEmptyString,
      witness: nonEmptyString,
      additional: array(object({ destination: nonEmptyString, member: nonEmptyString }), {
        nonEmpty: true,
      }),
    },
    ['member', 'behavior', 'additional'],
  ),
  (row, place, report) => {
    if (!row.member && !row.behavior) {
      report(place, 'name the retained "member" or "behavior".');
    }
    const test = isTestFile(row.upstream) || isTypeTestFile(row.upstream);
    if (test !== (row.relation === 'moved-test')) {
      report(
        place,
        'use "moved-test" for a test or type test and a source relation for a source file.',
      );
    }
    if (test && row.additional) {
      report(place, 'a moved test has one destination.');
    }
    const pairs = new Set([JSON.stringify([row.destination, row.member])]);
    row.additional?.forEach(({ destination, member }, i) => {
      const key = JSON.stringify([destination, member]);
      if (pairs.has(key)) {
        report(`${place}.additional[${i}]`, 'the row already names this destination and member.');
      }
      pairs.add(key);
    });
  },
);

const familyFile = withRule<FamilyFile>(
  object(
    {
      upstreamPaths: array(nonEmptyString, { nonEmpty: true }),
      matchedCommit: sha,
      relocations: array(relocation),
      exceptions: array(exceptionRow),
      surfaceAdditions: array(surfaceAddition),
      returnTypeDifferences: array(returnTypeDifference),
      notApplicableCommits: array(object({ sha, reason: nonEmptyString })),
    },
    ['relocations'],
  ),
  (family, _place, report) => {
    checkDuplicates(family.relocations ?? [], (row) => row.upstream, 'relocations', report);
    checkDuplicates(family.exceptions, targetKey, 'exceptions', report);
    checkDuplicates(
      family.surfaceAdditions,
      (row) => JSON.stringify([row.entry, memberOf(row)]),
      'surfaceAdditions',
      report,
    );
    checkDuplicates(
      family.returnTypeDifferences,
      (row) => row.entry,
      'returnTypeDifferences',
      report,
    );
  },
);

const upstreamFile = withRule<UpstreamFile>(
  object({
    commit: sha,
    describe: nonEmptyString,
    release: nonEmptyString,
    components: array(pattern(FAMILY_NAME, `a name that matches ${FAMILY_NAME}`), {
      nonEmpty: true,
    }),
    commits: array(object({ sha, date: nonEmptyString, subject: string, paths: strings }), {
      nonEmpty: true,
    }),
  }),
  (upstream, _place, report) => {
    if (upstream.commit !== upstream.commits.at(-1)?.sha) {
      report('commit', 'must be the "sha" of the last row of "commits".');
    }
    checkDuplicates(upstream.components, (name) => name, 'components', report);
    checkDuplicates(upstream.commits, (commit) => commit.sha, 'commits', report);
  },
);

const ownComponent = withRule<OwnComponent>(
  object(
    {
      standard: array(link, { nonEmpty: true }),
      reason: nonEmptyString,
      parts: array(nonEmptyString, { nonEmpty: true }),
      functions: array(nonEmptyString, { nonEmpty: true }),
      types: array(nonEmptyString, { nonEmpty: true }),
    },
    ['parts', 'functions', 'types'],
  ),
  (component, place, report) => {
    if (!component.parts && !component.functions) {
      report(place, 'needs the key "parts" or the key "functions".');
    }
    for (const key of ['standard', 'parts', 'functions', 'types'] as const) {
      checkDuplicates(component[key] ?? [], (item) => item, key, report);
    }
  },
);

const surfaceFile = object({
  file: nonEmptyString,
  parts: array(
    object(
      {
        name: string,
        tag: nullable(string),
        props: nullable(
          array(
            object({ name: string, required: boolean, type: string, default: nullable(string) }),
          ),
        ),
        state: nullable(object({ name: string, fields: strings })),
        actions: nullable(strings),
        changeEventReason: nullable(object({ name: string, values: strings })),
        code: strings,
      },
      ['code'],
    ),
  ),
  functions: array(object({ name: string, code: strings })),
  types: strings,
  additionalTypes: array(
    object({ name: string, constants: array(object({ name: string, value: string })) }, [
      'constants',
    ]),
  ),
  externalTypes: strings,
});

const extract = object({
  commit: sha,
  upstreamPaths: array(nonEmptyString, { nonEmpty: true }),
  sources: strings,
  testFiles: strings,
  typeTests: strings,
  surface: array(surfaceFile),
  pages: array(
    object(
      {
        file: nonEmptyString,
        referenceTags: strings,
        referenceBadges: record(oneOf(...HEADING_BADGES)),
      },
      ['referenceBadges'],
    ),
  ),
});

const betterRow = withRule<BetterRow>(
  object(
    {
      id: pattern(/^(?:VUE|BUG)-[0-9]+$/, 'VUE- or BUG- and a number'),
      evidence: array(link, { nonEmpty: true }),
      behavior: nonEmptyString,
      dueWith: upstreamRootPath,
      families: array(pattern(FAMILY_NAME, `a name that matches ${FAMILY_NAME}`)),
    },
    ['families'],
  ),
  (row, _place, report) => checkDuplicates(row.families ?? [], (name) => name, 'families', report),
);

export function validateFamilyFile(file: string, value: unknown): string[] {
  return problemsOf(file, familyFile, value);
}

export function validateOwnComponent(file: string, value: unknown): string[] {
  return problemsOf(file, ownComponent, value);
}

export function validateExtract(file: string, value: unknown): string[] {
  return problemsOf(file, extract, value);
}

export function validateUpstreamFile(file: string, value: unknown): string[] {
  return problemsOf(file, upstreamFile, value);
}

export function validateBetterRow(file: string, value: unknown): string[] {
  const problems = problemsOf(file, betterRow, value);
  const id = String((value as { id?: unknown } | null)?.id);
  if (problems.length === 0 && basename(file) !== `${id}.json`) {
    problems.push(`${file}: the file name must be ${id}.json, the id plus .json.`);
  }
  return problems;
}
