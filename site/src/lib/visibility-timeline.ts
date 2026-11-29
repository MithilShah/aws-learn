/**
 * Logic behind <VisibilityTimeline>: what happens to one SQS message when a
 * worker's processing time is compared with the queue's visibility timeout.
 * Pure functions, so the browser script stays thin and the model is
 * unit-tested.
 *
 * The model follows the SQS Developer Guide and API Reference:
 * - Receiving hides the message for the visibility timeout. If it isn't
 *   deleted by then, it becomes visible again and another consumer can
 *   receive it (with a new receipt handle).
 * - ChangeMessageVisibility extends the timeout while work continues (the
 *   heartbeat pattern), up to 12 hours from the first receive.
 * - Deleting with an old receipt handle succeeds, but the message might not
 *   be deleted. The model therefore only states what is certain: once a
 *   second worker has received the message, the work has run twice.
 *
 * Two workers, A and B, are always polling, so a visible message is received
 * at once.
 */

export const MAX_PROCESSING_SECONDS = 600;
export const MAX_TIMEOUT_SECONDS = 600;
/** The visibility timeout can't be extended past 12 hours from the first receive. */
export const TWELVE_HOURS = 43_200;

export interface TimelineInput {
  /** How long a worker takes to process the message, in seconds. */
  processing: number;
  /** The queue's visibility timeout, in seconds. */
  timeout: number;
  /** Whether the worker extends the timeout with ChangeMessageVisibility while it works. */
  heartbeat: boolean;
}

export type Worker = 'A' | 'B';

export interface TimelineEvent {
  /** Seconds after the first receive. */
  t: number;
  worker: Worker | null;
  text: string;
}

export interface Lane {
  worker: Worker;
  /** When this worker is processing the message: [start, end]. */
  work: [number, number];
  /** When the message is hidden because of this worker's receive: [start, end]. */
  hidden: [number, number];
}

export type Outcome = 'once' | 'twice';

export interface TimelineResult {
  input: TimelineInput;
  outcome: Outcome;
  /** How many times the heartbeat extended the timeout (0 without a heartbeat). */
  extensions: number;
  events: TimelineEvent[];
  lanes: Lane[];
  /** The end of the time axis, in seconds. */
  horizon: number;
  summary: string;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Make the input safe: whole seconds, processing 1–600, timeout 0–600. */
export function normalize(input: TimelineInput): TimelineInput {
  const whole = (n: number) => (Number.isFinite(n) ? Math.round(n) : 0);
  return {
    processing: clamp(whole(input.processing), 1, MAX_PROCESSING_SECONDS),
    timeout: clamp(whole(input.timeout), 0, MAX_TIMEOUT_SECONDS),
    heartbeat: Boolean(input.heartbeat),
  };
}

/** "45 s", "2.5 s" */
export function seconds(t: number): string {
  return `${Number.isInteger(t) ? t : t.toFixed(1)} s`;
}

/** The heartbeat's extension times: every half timeout, while the work is still running. */
export function heartbeatTimes(processing: number, timeout: number): number[] {
  if (timeout <= 0) return [];
  const step = timeout / 2;
  const times: number[] = [];
  for (let t = step; t < processing && t < TWELVE_HOURS; t += step) times.push(t);
  return times;
}

export function simulate(raw: TimelineInput): TimelineResult {
  const input = normalize(raw);
  const { processing: P, timeout: V, heartbeat } = input;
  const events: TimelineEvent[] = [];
  const add = (t: number, worker: Worker | null, text: string) => events.push({ t, worker, text });

  add(0, 'A', `Worker A receives the message (receive 1). It's hidden until ${seconds(V)}.`);

  // Safe: the work finishes before the message becomes visible again.
  if (V > 0 && P < V) {
    add(P, 'A', `Worker A finishes and deletes the message, ${seconds(V - P)} before the visibility timeout ends.`);
    return {
      input,
      outcome: 'once',
      extensions: 0,
      events,
      lanes: [{ worker: 'A', work: [0, P], hidden: [0, P] }],
      horizon: V,
      summary: `Processed once. Worker A finished at ${seconds(P)} and deleted the message before its ${seconds(V)} visibility timeout ran out.`,
    };
  }

  // Safe with a heartbeat: the worker keeps pushing the timeout out.
  if (heartbeat && V > 0) {
    const times = heartbeatTimes(P, V);
    for (const t of times) {
      add(t, 'A', `Worker A calls ChangeMessageVisibility. The message stays hidden until ${seconds(t + V)}.`);
    }
    add(P, 'A', 'Worker A finishes and deletes the message. It was never visible to Worker B.');
    return {
      input,
      outcome: 'once',
      extensions: times.length,
      events,
      lanes: [{ worker: 'A', work: [0, P], hidden: [0, P] }],
      horizon: P + V / 2,
      summary: `Processed once. Worker A extended the visibility timeout ${times.length} ${times.length === 1 ? 'time' : 'times'}, so the message stayed hidden until it finished at ${seconds(P)}.`,
    };
  }

  // Unsafe: the message reappears while Worker A is still working.
  if (V === 0) {
    add(0, 'B', 'With a visibility timeout of 0 s the message is never hidden, so Worker B receives it too (receive 2).');
  } else {
    add(V, null, `The visibility timeout ends while Worker A is still working. The message is visible again.`);
    add(V, 'B', `Worker B receives it (receive 2) with a new receipt handle. It's hidden until ${seconds(2 * V)}.`);
  }
  add(P, 'A', 'Worker A finishes. The card has been charged once.');
  add(
    P,
    'A',
    'Worker A deletes with the receipt handle from receive 1. The call succeeds, but because the message was received again since, it might not be deleted.',
  );
  if (V > 0) {
    add(2 * V, null, `Worker B's visibility timeout ends at ${seconds(2 * V)}, no later than B finishes, so the message can be received a third time.`);
  }
  add(V + P, 'B', 'Worker B finishes. The card has been charged a second time.');

  const ordered = events
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.t - b.e.t || a.i - b.i)
    .map(({ e }) => e);

  const summary =
    V === 0
      ? `The card was charged twice. A visibility timeout of 0 s never hides the message, so both workers received it at once.`
      : `The card was charged twice. Processing takes ${seconds(P)} but the visibility timeout is ${seconds(V)}, so the message became visible again at ${seconds(V)} and Worker B received it while Worker A was still working.`;

  return {
    input,
    outcome: 'twice',
    extensions: 0,
    events: ordered,
    lanes: [
      { worker: 'A', work: [0, P], hidden: [0, V] },
      { worker: 'B', work: [V, V + P], hidden: [V, 2 * V] },
    ],
    horizon: V + P,
    summary,
  };
}

/** Where a time falls on the axis, as a percentage (0–100). */
export function percent(t: number, horizon: number): number {
  if (horizon <= 0) return 0;
  return clamp((t / horizon) * 100, 0, 100);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The result as HTML: summary, a lane per worker (decorative; the event list
 * carries the same information as text) and the ordered event list. Used for
 * both the server render and the live update, so they can't drift apart.
 */
export function renderResult(r: TimelineResult): string {
  const pos = (a: number, b: number) =>
    `left:${percent(a, r.horizon).toFixed(2)}%;width:${(percent(b, r.horizon) - percent(a, r.horizon)).toFixed(2)}%`;
  const lanes = r.lanes
    .map(
      (lane) =>
        `<div class="vt-lane"><span class="vt-lane-label">Worker ${lane.worker}</span>` +
        `<span class="vt-track"><span class="vt-hidden" style="${pos(...lane.hidden)}"></span>` +
        `<span class="vt-work" style="${pos(...lane.work)}"></span></span></div>`,
    )
    .join('');
  const events = r.events
    .map(
      (e) =>
        `<li class="vt-event${e.worker ? ` vt-worker-${e.worker.toLowerCase()}` : ''}">` +
        `<span class="vt-t">${escapeHtml(seconds(e.t))}</span> <span>${escapeHtml(e.text)}</span></li>`,
    )
    .join('');
  return (
    `<div class="vt-result vt-${r.outcome}">` +
    `<p class="vt-summary">${escapeHtml(r.summary)}</p>` +
    `<div class="vt-chart" aria-hidden="true">${lanes}` +
    `<div class="vt-axis"><span>0 s</span><span>${escapeHtml(seconds(r.horizon))}</span></div>` +
    `<p class="vt-legend"><span class="vt-legend-item"><span class="vt-key vt-key-work"></span>Processing</span>` +
    `<span class="vt-legend-item"><span class="vt-key vt-key-hidden"></span>Hidden from other workers</span></p></div>` +
    `<ol class="vt-events">${events}</ol></div>`
  );
}
