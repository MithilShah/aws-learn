/**
 * Makes <VisibilityTimeline> interactive: two sliders (processing time and
 * visibility timeout) and a heartbeat checkbox. Every change re-runs the pure
 * simulate() from lib/visibility-timeline and re-renders the result with the
 * same renderResult() the server used, then announces the summary. Without
 * this script the component shows two fixed worked cases instead.
 */
import { renderResult, seconds, simulate } from '../lib/visibility-timeline';

function enhance(root: HTMLElement): void {
  const controls = root.querySelector<HTMLElement>('[data-vt-controls]');
  const processing = root.querySelector<HTMLInputElement>('[data-vt-processing]');
  const timeout = root.querySelector<HTMLInputElement>('[data-vt-timeout]');
  const heartbeat = root.querySelector<HTMLInputElement>('[data-vt-heartbeat]');
  const processingOut = root.querySelector<HTMLOutputElement>('[data-vt-processing-out]');
  const timeoutOut = root.querySelector<HTMLOutputElement>('[data-vt-timeout-out]');
  const output = root.querySelector<HTMLElement>('[data-vt-output]');
  const live = root.querySelector<HTMLElement>('[data-vt-live]');
  const caseLabel = root.querySelector<HTMLElement>('[data-vt-case]');
  if (!controls || !processing || !timeout || !heartbeat || !processingOut || !timeoutOut || !output || !live) return;

  const update = (): void => {
    const result = simulate({
      processing: Number(processing.value),
      timeout: Number(timeout.value),
      heartbeat: heartbeat.checked,
    });
    processingOut.textContent = seconds(result.input.processing);
    timeoutOut.textContent = seconds(result.input.timeout);
    processing.setAttribute('aria-valuetext', `${result.input.processing} seconds`);
    timeout.setAttribute('aria-valuetext', `${result.input.timeout} seconds`);
    output.innerHTML = renderResult(result);
    live.textContent = result.summary;
  };

  for (const el of [processing, timeout, heartbeat]) el.addEventListener('input', update);
  heartbeat.addEventListener('change', update);
  controls.hidden = false;
  caseLabel?.remove();
  root.classList.add('is-enhanced');
}

document.querySelectorAll<HTMLElement>('[data-visibility-timeline]').forEach(enhance);
