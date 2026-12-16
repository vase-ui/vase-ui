import { readFileSync } from 'node:fs';
import { caseVerdictOf, type BehaviorResults, type TimeResults } from './results.ts';
import { readResults } from './runner.ts';
import { TIME_METRICS } from './scenarios.ts';

type Timings = Record<string, Pick<TimeResults, 'metrics'>>;
type Behavior = Pick<BehaviorResults, 'checks' | 'runs'>;

interface Results {
  time?: { chromium?: Timings };
  behavior?: { chromium?: Behavior };
}

function differences(title: string, recorded: Set<string>, current: Set<string>) {
  const changes: string[] = [];
  for (const line of [...recorded].sort()) if (!current.has(line)) changes.push(`- ${line}`);
  for (const line of [...current].sort()) if (!recorded.has(line)) changes.push(`+ ${line}`);
  return changes.length
    ? [`### ${title} that differ from the recorded run`, '', '~~~diff', ...changes, '~~~', '']
    : [];
}

function failures(metrics: TimeResults['metrics'] = {}) {
  const lines = new Set<string>();
  for (const [metric, cells] of Object.entries(metrics)) {
    for (const [library, cell] of Object.entries(cells)) {
      if (cell && !Array.isArray(cell)) lines.add(`${metric}, ${library}: ${cell.failed}`);
    }
  }
  return lines;
}

export function compareTime(recorded: Timings = {}, current: Timings = {}) {
  const missing = TIME_METRICS.filter((metric) => {
    const cell = current.vapor?.metrics?.[metric]?.['vase-ui'];
    return Array.isArray(cell) ? cell.length === 0 || !cell.every(Number.isFinite) : !cell?.failed;
  });
  if (missing.length) {
    return {
      failed: true,
      summary: `The Vapor run has no Vase UI result for ${missing.join(', ')}.`,
    };
  }

  let failed = false;
  const summary: string[] = [];
  for (const setup of ['vdom', 'vapor-interop', 'vapor']) {
    const metrics = current[setup]?.metrics;
    if (!metrics || !Object.keys(metrics).length) {
      summary.push(`The current results have no run of ${setup}.`);
      failed = true;
      continue;
    }
    if (!recorded[setup]) summary.push(`The recorded results have no run of ${setup}.`);
    const changes = differences(
      `Failed scenarios of ${setup}`,
      failures(recorded[setup]?.metrics),
      failures(metrics),
    );
    summary.push(...changes);
    if (changes.length && setup !== 'vapor-interop') failed = true;
  }
  return { failed, summary: summary.join('\n') };
}

function cases(part: Behavior, checks: Behavior['checks']) {
  const errors = new Set<string>();
  const verdicts = new Set<string>();
  for (const [check, cells] of Object.entries(part.checks)) {
    if (!checks[check]) continue;
    for (const [library, items] of Object.entries(cells)) {
      for (const item of items ?? []) {
        const row = `${check}${item.case ? ` (${item.case})` : ''}, ${library}`;
        if (item.error !== undefined) errors.add(`${row}: ${item.error}`);
        verdicts.add(`${row}: ${caseVerdictOf(item, part.runs).replace('-', ' ')}`);
      }
    }
  }
  return { errors, verdicts };
}

export function compareBehavior(recorded?: Behavior, current?: Behavior) {
  if (!current || !Object.keys(current.checks).length) {
    return { failed: true, summary: 'The current results have no behavior run.' };
  }
  if (!recorded) return { failed: false, summary: 'The recorded results have no behavior run.' };
  const before = cases(recorded, recorded.checks);
  const after = cases(current, recorded.checks);
  const verdicts = differences('Verdicts', before.verdicts, after.verdicts);
  const errors = differences('Errors', before.errors, after.errors);
  return { failed: errors.length > 0, summary: [...verdicts, ...errors].join('\n') };
}

if (import.meta.main) {
  const [, , kind, path] = process.argv;
  if (!path || (kind !== 'time' && kind !== 'behavior')) {
    throw new Error('Use smoke.ts <time|behavior> <recorded.json>.');
  }
  const recorded = JSON.parse(readFileSync(path, 'utf8')) as Results;
  const current = readResults() as Results;
  const result =
    kind === 'time'
      ? compareTime(recorded.time?.chromium, current.time?.chromium)
      : compareBehavior(recorded.behavior?.chromium, current.behavior?.chromium);
  if (result.summary) console.log(result.summary);
  if (result.failed) process.exitCode = 1;
}
