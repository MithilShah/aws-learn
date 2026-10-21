import { describe, expect, it } from 'vitest';
import {
  bytesScanned,
  clampFraction,
  formatBytes,
  relativeCostPercent,
  scanSummary,
  scannedFraction,
  type ScanInputs,
} from '../src/lib/scan-cost';
import { COLUMN_FRACTION, PARTITION_FRACTION, TOTAL_BYTES, scenarios } from '../src/lib/scan-cost-data';

const inputs = (over: Partial<ScanInputs> = {}): ScanInputs => ({
  partitioned: false,
  columnar: false,
  partitionFraction: PARTITION_FRACTION,
  columnFraction: COLUMN_FRACTION,
  ...over,
});

describe('clampFraction', () => {
  it('keeps a normal fraction unchanged', () => {
    expect(clampFraction(0.25)).toBe(0.25);
  });

  it('caps above 1 at 1 and floors non-positive values just above 0', () => {
    expect(clampFraction(2)).toBe(1);
    expect(clampFraction(0)).toBeGreaterThan(0);
    expect(clampFraction(-5)).toBeGreaterThan(0);
  });

  it('falls back to a full scan for NaN', () => {
    expect(clampFraction(Number.NaN)).toBe(1);
  });
});

describe('scannedFraction', () => {
  it('is a full scan (1) for plain CSV with no partitioning', () => {
    expect(scannedFraction(inputs())).toBe(1);
  });

  it('applies only the partition fraction when partitioned CSV', () => {
    expect(scannedFraction(inputs({ partitioned: true }))).toBeCloseTo(PARTITION_FRACTION, 10);
  });

  it('applies only the column fraction when columnar but unpartitioned', () => {
    expect(scannedFraction(inputs({ columnar: true }))).toBeCloseTo(COLUMN_FRACTION, 10);
  });

  it('multiplies both reductions when partitioned and columnar', () => {
    expect(scannedFraction(inputs({ partitioned: true, columnar: true }))).toBeCloseTo(
      PARTITION_FRACTION * COLUMN_FRACTION,
      10,
    );
  });

  it('never exceeds a full scan', () => {
    const f = scannedFraction(inputs({ partitioned: true, columnar: true, partitionFraction: 9, columnFraction: 9 }));
    expect(f).toBeLessThanOrEqual(1);
  });
});

describe('bytesScanned and relativeCostPercent', () => {
  it('a full CSV scan reads the whole table and costs 100%', () => {
    expect(bytesScanned(TOTAL_BYTES, inputs())).toBe(TOTAL_BYTES);
    expect(relativeCostPercent(inputs())).toBe(100);
  });

  it('partitioned + columnar scans far less and costs far less', () => {
    const best = inputs({ partitioned: true, columnar: true });
    expect(bytesScanned(TOTAL_BYTES, best)).toBeLessThan(TOTAL_BYTES * 0.01);
    expect(relativeCostPercent(best)).toBeLessThan(1);
  });

  it('cost tracks bytes scanned (both scale by the same fraction)', () => {
    const i = inputs({ columnar: true });
    expect(relativeCostPercent(i) / 100).toBeCloseTo(bytesScanned(TOTAL_BYTES, i) / TOTAL_BYTES, 10);
  });

  it('treats a negative table size as zero', () => {
    expect(bytesScanned(-100, inputs())).toBe(0);
  });
});

describe('formatBytes', () => {
  it('scales into sensible units (base 1000)', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(999)).toBe('999 B');
    expect(formatBytes(1_500_000)).toBe('1.5 MB');
    expect(formatBytes(365_000_000_000)).toBe('365 GB');
  });
});

describe('scanSummary', () => {
  it('reads as a single human sentence with the percentage', () => {
    const text = scanSummary(TOTAL_BYTES, inputs());
    expect(text).toContain('365 GB');
    expect(text).toContain('100%');
  });
});

describe('scenario data', () => {
  it('starts from the full CSV scan and ends at the most optimized layout', () => {
    const fractions = scenarios.map((s) => scannedFraction(s.inputs));
    // First scenario is the full-scan baseline (largest); last is the best (smallest).
    expect(fractions[0]).toBe(Math.max(...fractions));
    expect(fractions[fractions.length - 1]).toBe(Math.min(...fractions));
  });

  it('has the full CSV scan first as the 100% baseline', () => {
    expect(relativeCostPercent(scenarios[0].inputs)).toBe(100);
  });

  it('has unique scenario ids', () => {
    expect(new Set(scenarios.map((s) => s.id)).size).toBe(scenarios.length);
  });
});
