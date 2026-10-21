/**
 * Makes <ScanCostExplorer> interactive: two checkboxes (partition by day,
 * store as Parquet) change how much of the example table a query scans, and
 * the component shows the bytes scanned and the relative cost as text and a
 * bar. Without this script the component shows a table of worked scenarios.
 *
 * All the arithmetic is the pure scan-cost module, so the bar and the tally
 * always agree with the unit-tested numbers.
 */
import { bytesScanned, formatBytes, relativeCostPercent, scanSummary, type ScanInputs } from '../lib/scan-cost';
import { COLUMN_FRACTION, PARTITION_FRACTION, TOTAL_BYTES } from '../lib/scan-cost-data';

function enhance(root: HTMLElement): void {
  const ui = root.querySelector<HTMLElement>('[data-scx-ui]');
  const table = root.querySelector<HTMLElement>('[data-scx-table]');
  const partitionEl = root.querySelector<HTMLInputElement>('[data-scx-partition]');
  const columnarEl = root.querySelector<HTMLInputElement>('[data-scx-columnar]');
  const barEl = root.querySelector<HTMLElement>('[data-scx-bar]');
  const scannedEl = root.querySelector<HTMLElement>('[data-scx-scanned]');
  const pctEl = root.querySelector<HTMLElement>('[data-scx-pct]');
  const liveEl = root.querySelector<HTMLElement>('[data-scx-live]');
  if (!ui || !table || !partitionEl || !columnarEl || !barEl || !scannedEl || !pctEl || !liveEl) return;

  ui.hidden = false;
  table.hidden = true;

  function update(): void {
    const inputs: ScanInputs = {
      partitioned: partitionEl!.checked,
      columnar: columnarEl!.checked,
      partitionFraction: PARTITION_FRACTION,
      columnFraction: COLUMN_FRACTION,
    };
    const scanned = bytesScanned(TOTAL_BYTES, inputs);
    const pct = relativeCostPercent(inputs);
    const pctRounded = Math.round(pct);
    scannedEl!.textContent = formatBytes(scanned);
    pctEl!.textContent = `${pctRounded}%`;
    // Keep a sliver visible even for tiny fractions so the bar reads as "data".
    barEl!.style.width = `${Math.max(0.5, pct)}%`;
    barEl!.setAttribute('aria-valuenow', String(pctRounded));
    liveEl!.textContent = scanSummary(TOTAL_BYTES, inputs);
  }

  partitionEl.addEventListener('change', update);
  columnarEl.addEventListener('change', update);
  update();
  root.classList.add('is-enhanced');
}

document.querySelectorAll<HTMLElement>('[data-scan-cost]').forEach(enhance);
