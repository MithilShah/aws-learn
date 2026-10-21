/**
 * The example dataset and worked scenarios for <ScanCostExplorer>. Kept
 * separate from the engine (scan-cost.ts) so the numbers can be unit-tested.
 * The example is a year of web-access logs; the figures are illustrative of
 * the relationship Athena's pricing creates (cost tracks data scanned), not a
 * price quote.
 */
import type { ScanInputs } from './scan-cost';

/** Total size of the example table: a year of access logs. */
export const TOTAL_BYTES = 365_000_000_000; // ~365 GB, one GB-ish per day.

/** The query reads one day out of 365 when it can prune by partition. */
export const PARTITION_FRACTION = 1 / 365;

/** The query selects 3 of 20 columns when the format lets it skip the rest. */
export const COLUMN_FRACTION = 3 / 20;

/** The four combinations, worst to best, for the static fallback table. */
export interface Scenario {
  id: string;
  label: string;
  inputs: ScanInputs;
  note: string;
}

const base = { partitionFraction: PARTITION_FRACTION, columnFraction: COLUMN_FRACTION };

export const scenarios: Scenario[] = [
  {
    id: 'csv-full',
    label: 'CSV, not partitioned',
    inputs: { partitioned: false, columnar: false, ...base },
    note: 'A full scan of every file and every column — the baseline.',
  },
  {
    id: 'csv-partitioned',
    label: 'CSV, partitioned by day',
    inputs: { partitioned: true, columnar: false, ...base },
    note: 'Reads one day instead of a year, but still every column in those files.',
  },
  {
    id: 'parquet-full',
    label: 'Parquet, not partitioned',
    inputs: { partitioned: false, columnar: true, ...base },
    note: 'Reads only the selected columns, but across the whole year of data.',
  },
  {
    id: 'parquet-partitioned',
    label: 'Parquet, partitioned by day',
    inputs: { partitioned: true, columnar: true, ...base },
    note: 'Reads one day and only the selected columns — the least data scanned.',
  },
];
