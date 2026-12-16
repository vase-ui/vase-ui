import type { TimeResults } from './results.ts';
import { readResults } from './runner.ts';
import { TIME_METRICS } from './scenarios.ts';

export function missingVaporMetrics(metrics: TimeResults['metrics'] = {}) {
  return TIME_METRICS.filter((metric) => {
    const cell = metrics[metric]?.['vase-ui'];
    // The workflow compares failures with the recorded run.
    return Array.isArray(cell) ? cell.length === 0 || !cell.every(Number.isFinite) : !cell?.failed;
  });
}

if (import.meta.main) {
  const time = readResults().time as Record<string, Record<string, TimeResults>> | undefined;
  const missing = missingVaporMetrics(time?.chromium?.vapor?.metrics);
  if (missing.length) {
    throw new Error(`The Vapor run has no Vase UI result for ${missing.join(', ')}.`);
  }
}
