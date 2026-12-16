import type { SizeCell, TimeTableCell } from '../../../scripts/docs/benchmarksReport.ts';
import type { Comparison } from '../../../benchmarks/statistics.ts';
import { data } from '../../benchmarks.data.ts';

const BYTES = new Intl.NumberFormat('en-US');

export function formatBytes(bytes: number): string {
  return BYTES.format(bytes);
}

export function sizeCellText(cell: SizeCell | undefined, unit: 'raw' | 'gzip' | 'brotli'): string {
  if (cell === undefined || cell === 'not-measured') {
    return 'Not measured yet';
  }
  if (cell === 'not-provided') {
    return 'Not provided';
  }
  return formatBytes(cell[unit]);
}

const RATIO = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Milliseconds with 3 significant digits, and no fraction from 1,000 up. */
export function formatMilliseconds(milliseconds: number): string {
  const digits = milliseconds < 1 ? 3 : milliseconds < 10 ? 2 : milliseconds < 100 ? 1 : 0;
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(milliseconds)} ms`;
}

/** A median or a p90 of the heap can fall between two samples, so the bytes are rounded. */
export function formatMeasure(value: number, unit: 'ms' | 'bytes'): string {
  return unit === 'ms' ? formatMilliseconds(value) : `${formatBytes(Math.round(value))} bytes`;
}

export function formatRatio(ratio: number): string {
  return `${RATIO.format(ratio)}×`;
}

export function formatInterval([low, high]: readonly [number, number]): string {
  return `${RATIO.format(low)} to ${RATIO.format(high)}`;
}

const VERDICTS = {
  ms: { slower: 'Slower', faster: 'Faster', none: 'No difference above 5% detected' },
  bytes: { slower: 'More', faster: 'Less', none: 'No difference above 5% detected' },
} as const;

/** The verdict of a comparison, in words of time or of memory. */
export function verdictText(comparison: Comparison, unit: 'ms' | 'bytes'): string {
  return VERDICTS[unit][comparison.verdict];
}

/**
 * The first line of a time cell, in bold, and the lines below it. `note` is the note of a verdict
 * where Vase UI loses, which the last line links.
 */
export function timeCellText(
  cell: TimeTableCell | undefined,
  unit: 'ms' | 'bytes',
): { first: string; lines: string[]; note?: string | undefined } {
  if (cell === undefined || cell === 'not-measured') {
    return { first: 'Not measured yet', lines: [] };
  }
  if (cell === 'not-provided') {
    return { first: 'Not provided', lines: [] };
  }
  if (cell.kind === 'failed') {
    return { first: 'Fails', lines: [cell.reason] };
  }
  const lines = [`p90 ${formatMeasure(cell.p90, unit)}`];
  if (cell.comparison) {
    lines.push(
      `${formatRatio(cell.comparison.ratio)} Vase UI (${formatInterval(cell.comparison.interval)})`,
      verdictText(cell.comparison, unit),
    );
  }
  return { first: formatMeasure(cell.median, unit), lines, note: cell.note };
}

const ENGINE_NAMES: Record<string, string> = {
  chromium: 'Chromium',
  firefox: 'Firefox',
  webkit: 'WebKit',
};

export function engineName(engine: string): string {
  return ENGINE_NAMES[engine] ?? engine;
}

/** The engine of a timing job, with the version of its browser and its CPU slowdown. */
export function engineHeading(run: {
  engine: string;
  browserVersion: string;
  cpuThrottle: number | null;
}): string {
  const slowdown = run.cpuThrottle === null ? '' : `, CPU ${String(run.cpuThrottle)} times slower`;
  return `${engineName(run.engine)} ${run.browserVersion}${slowdown}`;
}

export function libraryName(id: string): string {
  return data.libraries.find((library) => library.id === id)?.name ?? id;
}

/**
 * The head of the column of a library in a table of a setup. Base UI is the reference from React. In
 * the Vapor app, a library with no Vapor components renders through `vaporInteropPlugin`.
 */
export function columnName(id: string, setup?: string): string {
  const library = data.libraries.find((item) => item.id === id);
  if (id === 'base-ui') {
    return `${libraryName(id)} (React reference)`;
  }
  if (setup === 'vapor' && library?.vaporComponents === undefined) {
    return `${libraryName(id)} (through vaporInteropPlugin)`;
  }
  if (setup === 'vapor' && library?.vaporComponents === 'entry') {
    return `${libraryName(id)} (Vapor entry)`;
  }
  return libraryName(id);
}

export function setupName(setup: string): string {
  return data.setups.find((item) => item.id === setup)?.name ?? setup;
}

/** The setup with its version of Vue, such as `Vapor app, Vue 3.6.0-rc.16`. */
export function setupHeading(setup: string): string {
  const found = data.setups.find((item) => item.id === setup);
  return found === undefined ? setup : `${found.name}, Vue ${found.version}`;
}
