/**
 * Logic behind <ScanCostExplorer> and <CostMeter>: how much data an Athena
 * query scans, and therefore its relative cost, given how the data is laid
 * out. Pure functions, so the browser scripts stay thin and the numbers are
 * unit-tested.
 *
 * Athena is priced on data scanned, so two choices dominate a query's cost:
 *  - Partitioning lets a query read only the matching partitions (e.g. one
 *    day out of a year) instead of the whole table.
 *  - Columnar formats such as Apache Parquet let a query read only the
 *    columns it selects, instead of every column in every row (as a row
 *    format like CSV must).
 * Both reduce the bytes scanned; this module models that reduction relative
 * to a full scan of a plain CSV table, so the UI can show "how much less".
 */

/** A reader's choices for a query. */
export interface ScanInputs {
  /** Is the table partitioned AND does the query filter on the partition key? */
  partitioned: boolean;
  /** Is the data stored in a columnar format (Parquet/ORC) rather than CSV? */
  columnar: boolean;
  /**
   * Fraction of partitions a partitioned query actually reads (0–1].
   * e.g. one day out of 365 ≈ 0.0027. Ignored when not partitioned.
   */
  partitionFraction: number;
  /**
   * Fraction of columns the query selects (0–1], used only for columnar
   * data. e.g. selecting 3 of 20 columns = 0.15. A row format must read all
   * columns regardless, so this has no effect when columnar is false.
   */
  columnFraction: number;
}

/** Clamp a fraction into the (0, 1] range so a scan is never zero or >100%. */
export function clampFraction(value: number): number {
  if (Number.isNaN(value)) return 1;
  if (value <= 0) return 0.0001;
  return value > 1 ? 1 : value;
}

/**
 * Fraction of the full table a query scans, in (0, 1].
 * 1 means a full scan of a plain CSV table (the baseline); 0.25 means the
 * query reads a quarter as much data, so it costs about a quarter as much.
 */
export function scannedFraction(inputs: ScanInputs): number {
  let fraction = 1;
  if (inputs.partitioned) fraction *= clampFraction(inputs.partitionFraction);
  if (inputs.columnar) fraction *= clampFraction(inputs.columnFraction);
  return fraction;
}

/** Bytes a query scans, given the total table size. */
export function bytesScanned(totalBytes: number, inputs: ScanInputs): number {
  return Math.max(0, totalBytes) * scannedFraction(inputs);
}

/**
 * Relative cost of a query compared with a full CSV scan of the same table,
 * as a percentage (100 = the full-scan baseline). Athena bills by data
 * scanned, so cost tracks bytes scanned directly.
 */
export function relativeCostPercent(inputs: ScanInputs): number {
  return scannedFraction(inputs) * 100;
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const;

/** Human-readable size, e.g. 1_500_000 -> "1.5 MB". Base-1000 (as AWS bills). */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < UNITS.length - 1) {
    value /= 1000;
    unit++;
  }
  const rounded = value >= 100 || Number.isInteger(value) ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${UNITS[unit]}`;
}

/** A one-line text summary of the scan, for a live region or caption. */
export function scanSummary(totalBytes: number, inputs: ScanInputs): string {
  const scanned = bytesScanned(totalBytes, inputs);
  const pct = Math.round(relativeCostPercent(inputs));
  return `Scans ${formatBytes(scanned)} of ${formatBytes(totalBytes)} — about ${pct}% of a full CSV scan's cost.`;
}
