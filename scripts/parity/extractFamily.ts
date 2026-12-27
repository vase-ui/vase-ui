import { splitHeadingBadge } from './headingBadge.ts';
import type { HeadingBadge } from './headingBadge.ts';
import type { FamilyExtract, FamilyFile } from './parityFiles.ts';
import { isTestFile, isTypeTestFile, isUnderMappedRoot, matchesAny } from './paths.ts';
import { readTypesMd } from './typesMd.ts';

type Page = FamilyExtract['pages'][number];

/** A path exists when it is a file, or a folder with a file in it. */
export function pathExists(files: readonly string[], path: string): boolean {
  return files.includes(path) || files.some((file) => file.startsWith(`${path}/`));
}

export function missingPaths(
  commit: string,
  files: readonly string[],
  paths: { place: string; path: string }[],
): string[] {
  return paths
    .filter(({ path }) => !pathExists(files, path))
    .map(
      ({ place, path }) =>
        `${place}: "${path}" does not exist in Base UI at commit ${commit}. Correct the path.`,
    );
}

/**
 * The names of the `<Types…>` tags that start a line of a `page.mdx`, in the sequence of the page.
 * Only these tags hold the sequence in which the page shows the parts of its API reference. The
 * result also has the badge of each tag whose heading has one. A badge belongs to its heading, so
 * each tag below the heading has it, until the next heading.
 */
function readReference(text: string): Pick<Page, 'referenceTags' | 'referenceBadges'> {
  const referenceTags: string[] = [];
  const referenceBadges: Record<string, HeadingBadge> = {};
  let badge: HeadingBadge | undefined;
  let inFence = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) {
      inFence = !inFence;
    }
    // A line of a code sample that starts with `#` is a comment of a shell, not a heading.
    const heading = inFence ? null : /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      // As on the site of Base UI, a heading of level 1 does not take a badge.
      badge = heading[1] === '#' ? undefined : splitHeadingBadge(heading[2])?.badge;
    }
    const tag = /^<(Types\w*(?:\.\w+)?)/.exec(line)?.[1];
    if (tag !== undefined) {
      referenceTags.push(tag);
      if (badge !== undefined) {
        referenceBadges[tag] = badge;
      }
    }
  }
  return Object.keys(referenceBadges).length > 0
    ? { referenceTags, referenceBadges }
    : { referenceTags };
}

export function buildExtract(
  family: FamilyFile,
  files: readonly string[],
  read: (path: string) => string,
): FamilyExtract {
  for (const glob of family.upstreamPaths) {
    if (!files.some((file) => matchesAny(file, [glob]))) {
      throw new Error(
        `The glob "${glob}" matches no file at commit ${family.matchedCommit}. Correct "upstreamPaths" in the family file.`,
      );
    }
  }
  const matched = files.filter((file) => matchesAny(file, family.upstreamPaths));
  const mapped = matched.filter(isUnderMappedRoot);
  return {
    commit: family.matchedCommit,
    upstreamPaths: family.upstreamPaths,
    sources: mapped.filter((file) => !isTestFile(file) && !isTypeTestFile(file)).sort(),
    testFiles: mapped.filter(isTestFile).sort(),
    typeTests: mapped.filter(isTypeTestFile).sort(),
    surface: matched
      .filter((file) => file.endsWith('/types.md'))
      .sort()
      .map((file) => readTypesMd(file, read(file))),
    pages: matched
      .filter((file) => file.endsWith('/page.mdx'))
      .sort()
      .map((file) => ({ file, ...readReference(read(file)) })),
  };
}
