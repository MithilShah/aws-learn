/**
 * Makes <BacklogCalculator> interactive: four number fields (messages,
 * instances, processing time per message, acceptable latency). Every change
 * re-runs the pure calculate() from lib/backlog-calculator and re-renders the
 * result with the same renderResult() the server used, then announces the
 * summary. "Reset" restores the EC2 Auto Scaling docs example. Without this
 * script the component shows that worked example.
 */
import { calculate, renderResult, type BacklogInput } from '../lib/backlog-calculator';

type Key = keyof BacklogInput;

function enhance(root: HTMLElement): void {
  const fields = root.querySelector<HTMLElement>('[data-bc-fields]');
  const output = root.querySelector<HTMLElement>('[data-bc-output]');
  const live = root.querySelector<HTMLElement>('[data-bc-live]');
  const reset = root.querySelector<HTMLButtonElement>('[data-bc-reset]');
  const inputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-bc-input]'));
  if (!fields || !output || !live || !reset || inputs.length !== 4) return;
  const defaults = new Map(inputs.map((el) => [el, el.value]));

  const update = (): void => {
    const values = Object.fromEntries(inputs.map((el) => [el.dataset.bcInput as Key, Number(el.value)])) as unknown as BacklogInput;
    const result = calculate(values);
    output.innerHTML = renderResult(result);
    live.textContent = result.summary;
  };

  for (const el of inputs) el.addEventListener('input', update);
  reset.addEventListener('click', () => {
    for (const el of inputs) el.value = defaults.get(el) ?? el.value;
    update();
    inputs[0].focus();
  });

  fields.hidden = false;
  reset.hidden = false;
  root.querySelector('[data-bc-case]')?.remove();
  root.classList.add('is-enhanced');
}

document.querySelectorAll<HTMLElement>('[data-backlog-calculator]').forEach(enhance);
