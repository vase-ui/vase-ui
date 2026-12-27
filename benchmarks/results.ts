/**
 * The samples of a metric of a library, in the order of the rounds. A round in which a page load of
 * the visit runs out for the first time gives no library a sample, so a metric can have fewer
 * samples than `rounds`. Sample `i` of each library of a metric comes from the same round.
 */
export type TimeCell = number[] | { failed: string } | null;

/** One setup of a timing job. A job times one engine and one or more setups. */
export interface TimeResults {
  browserVersion: string;
  playwright: string;
  machine: { os: string; cpu: string; cores: number; memory: number };
  /** The CPU slowdown of Chromium, or `null` for an engine with no such control. */
  cpuThrottle: number | null;
  /**
   * The setups of the job. They share each round and the machine, so a ratio of two setups needs
   * the samples of one job.
   */
  setups: string[];
  rounds: number;
  /** The samples of each metric, such as `Dialog.open`, by library. */
  metrics: Record<string, Record<string, TimeCell>>;
}

/** The result of one case of a behavior check for one library, over the runs. */
export interface BehaviorCase {
  /** The case, or `null` for a check with no cases. */
  case: string | null;
  /** The runs that passed. */
  passes: number;
  /** The runs whose frames have no gap above the limit of `behavior/samples.ts`. */
  valid: number;
  /** The measures of the runs, each one once. */
  measure: string;
  /** Why the case failed: the reason of the first run that gives one. */
  reason?: string;
  /** The first line of the first error of a run: a thrown step, a page error or a console error. */
  error?: string;
}

/** One behavior job: one engine. The Vue libraries run in the setup `vdom`, Base UI in `react`. */
export interface BehaviorResults {
  browserVersion: string;
  playwright: string;
  machine: TimeResults['machine'];
  /** The runs of each case. */
  runs: number;
  /**
   * The cases of each check, such as `nested-dialogs.focus-returns`, by library. A library with no
   * fixture for the check has `null`.
   */
  checks: Record<string, Record<string, BehaviorCase[] | null>>;
}

/**
 * The verdict of one case over its runs. A case has a verdict when 2 of 3 runs, or the same part of
 * another count of runs, are valid. Else it is `not-measured`.
 */
export type BehaviorCaseVerdict = 'pass' | 'fail' | 'not-stable' | 'not-measured';

export function caseVerdictOf(result: BehaviorCase, runs: number): BehaviorCaseVerdict {
  if (result.valid * 3 < runs * 2) {
    return 'not-measured';
  }
  if (result.passes === result.valid) {
    return 'pass';
  }
  return result.passes === 0 ? 'fail' : 'not-stable';
}
