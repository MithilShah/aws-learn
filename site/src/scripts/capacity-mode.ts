/**
 * Makes <CapacityPicker> interactive: a dropdown for the throughput shape and
 * a checkbox for "hands-off" produce a recommended Kinesis capacity mode with
 * a reason. Without this script the component shows a table of worked
 * scenarios instead.
 *
 * The recommendation is the pure recommend() from lib/capacity-mode, so the UI
 * always agrees with the unit-tested logic.
 */
import { modeLabel, recommend, type ThroughputShape } from '../lib/capacity-mode';

function enhance(root: HTMLElement): void {
  const ui = root.querySelector<HTMLElement>('[data-cap-ui]');
  const table = root.querySelector<HTMLElement>('[data-cap-table]');
  const shapeEl = root.querySelector<HTMLSelectElement>('[data-cap-shape]');
  const handsOffEl = root.querySelector<HTMLInputElement>('[data-cap-handsoff]');
  const modeEl = root.querySelector<HTMLElement>('[data-cap-mode]');
  const reasonEl = root.querySelector<HTMLElement>('[data-cap-reason]');
  const liveEl = root.querySelector<HTMLElement>('[data-cap-live]');
  if (!ui || !table || !shapeEl || !handsOffEl || !modeEl || !reasonEl || !liveEl) return;

  ui.hidden = false;
  table.hidden = true;

  function update(): void {
    const rec = recommend({
      shape: shapeEl!.value as ThroughputShape,
      wantsHandsOff: handsOffEl!.checked,
    });
    modeEl!.textContent = modeLabel(rec.mode);
    reasonEl!.textContent = rec.reason;
    liveEl!.textContent = `Recommended: ${modeLabel(rec.mode)}. ${rec.reason}`;
  }

  shapeEl.addEventListener('change', update);
  handsOffEl.addEventListener('change', update);
  update();
  root.classList.add('is-enhanced');
}

document.querySelectorAll<HTMLElement>('[data-capacity-picker]').forEach(enhance);
