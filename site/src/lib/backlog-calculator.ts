/**
 * Logic behind <BacklogCalculator>: the EC2 Auto Scaling "backlog per
 * instance" method for scaling queue workers, from the EC2 Auto Scaling User
 * Guide ("Scaling policy based on Amazon SQS"). Pure functions, so the browser
 * script stays thin and the math is unit-tested.
 *
 * - Backlog per instance = messages available (ApproximateNumberOfMessages /
 *   ApproximateNumberOfMessagesVisible) ÷ InService instances.
 * - Acceptable backlog per instance (the target value) = acceptable latency ÷
 *   average processing time per message.
 * - Target tracking then aims for the instance count that brings backlog per
 *   instance back to the target. The docs' example: 1,500 messages, 10
 *   instances, 0.1 s per message, 10 s acceptable latency -> target 100,
 *   backlog per instance 150, scale out by 5.
 */

export interface BacklogInput {
  /** Messages available for retrieval from the queue. */
  messages: number;
  /** Instances in the InService state. */
  instances: number;
  /** Average time one instance takes to process one message, in seconds. */
  secondsPerMessage: number;
  /** The longest acceptable latency for a message, in seconds. */
  acceptableLatency: number;
}

export type BacklogStatus = 'scale-out' | 'scale-in' | 'on-target' | 'impossible';

export interface BacklogResult {
  input: BacklogInput;
  status: BacklogStatus;
  /** Acceptable backlog per instance: the target tracking target value. */
  target: number;
  /** Current backlog per instance, or null with no running instances. */
  backlogPerInstance: number | null;
  /** Instances needed to bring backlog per instance down to the target. */
  desired: number;
  /** desired - instances (positive: scale out; negative: scale in). */
  change: number;
  summary: string;
}

const MAX = 1_000_000_000;

/** Make the input safe: non-negative, finite, with positive times. */
export function normalize(input: BacklogInput): BacklogInput {
  const num = (n: number, lo: number) => (Number.isFinite(n) ? Math.min(MAX, Math.max(lo, n)) : lo);
  return {
    messages: Math.round(num(input.messages, 0)),
    instances: Math.round(num(input.instances, 0)),
    secondsPerMessage: num(input.secondsPerMessage, 0.001),
    acceptableLatency: num(input.acceptableLatency, 0.001),
  };
}

/** Round for display: whole numbers stay whole, others get up to 2 decimals. */
export function round(n: number): string {
  return Number.isInteger(n) ? n.toLocaleString('en-US') : Number(n.toFixed(2)).toLocaleString('en-US');
}

export function calculate(raw: BacklogInput): BacklogResult {
  const input = normalize(raw);
  const { messages, instances, secondsPerMessage, acceptableLatency } = input;
  const target = acceptableLatency / secondsPerMessage;
  const backlogPerInstance = instances > 0 ? messages / instances : null;

  if (target < 1) {
    return {
      input,
      status: 'impossible',
      target,
      backlogPerInstance,
      desired: instances,
      change: 0,
      summary: `An instance needs ${round(secondsPerMessage)} s per message, longer than the ${round(acceptableLatency)} s acceptable latency, so no number of instances can meet it. Make processing faster or accept a longer latency.`,
    };
  }

  const desired = Math.ceil(messages / target);
  const change = desired - instances;
  const status: BacklogStatus = change > 0 ? 'scale-out' : change < 0 ? 'scale-in' : 'on-target';
  const per = backlogPerInstance === null ? 'there are no running instances' : `backlog per instance is ${round(backlogPerInstance)}`;
  const action =
    status === 'scale-out'
      ? `scale out by ${round(change)} to ${round(desired)} instances`
      : status === 'scale-in'
        ? `scale in by ${round(-change)} to ${round(desired)} instances`
        : `stay at ${round(desired)} instances`;
  return {
    input,
    status,
    target,
    backlogPerInstance,
    desired,
    change,
    summary: `The target is ${round(target)} messages per instance and ${per}, so target tracking would ${action}.`,
  };
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The result as HTML, used for both the server render and the live update. */
export function renderResult(r: BacklogResult): string {
  const { messages, instances, secondsPerMessage, acceptableLatency } = r.input;
  const rows: [string, string, string][] = [
    ['Target (acceptable backlog per instance)', `${round(acceptableLatency)} s ÷ ${round(secondsPerMessage)} s`, round(r.target)],
    [
      'Backlog per instance',
      `${round(messages)} ÷ ${round(instances)}`,
      r.backlogPerInstance === null ? 'no instances' : round(r.backlogPerInstance),
    ],
  ];
  if (r.status !== 'impossible') {
    rows.push(['Instances needed', `${round(messages)} ÷ ${round(r.target)}, rounded up`, round(r.desired)]);
  }
  const body = rows
    .map(([label, formula, value]) => `<tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(formula)}</td><td>${escapeHtml(value)}</td></tr>`)
    .join('');
  return (
    `<div class="bc-result bc-${r.status}">` +
    `<table class="bc-table"><thead><tr><th scope="col">Value</th><th scope="col">Calculation</th><th scope="col">Result</th></tr></thead><tbody>${body}</tbody></table>` +
    `<p class="bc-summary">${escapeHtml(r.summary)}</p></div>`
  );
}
