/**
 * Options and worked scenarios for <CapacityPicker>. Kept separate from the
 * engine (capacity-mode.ts) so the choices and their recommendations can be
 * unit-tested. Every recommendation follows the on-demand vs provisioned
 * guidance in the Kinesis Data Streams docs.
 */
import type { ThroughputShape, WorkloadInputs } from './capacity-mode';

export const shapeOptions: { value: ThroughputShape; label: string }[] = [
  { value: 'spiky', label: 'Spiky / unpredictable' },
  { value: 'steady', label: 'Steady and well understood' },
  { value: 'unknown', label: 'Not known yet' },
];

/** Worked scenarios for the static (no-JS) fallback table. */
export interface Scenario {
  id: string;
  label: string;
  inputs: WorkloadInputs;
}

export const scenarios: Scenario[] = [
  {
    id: 'launch-spike',
    label: 'A product-launch stream with unpredictable, bursty traffic',
    inputs: { shape: 'spiky', wantsHandsOff: false },
  },
  {
    id: 'new-unknown',
    label: 'A brand-new stream whose throughput you can\u2019t predict yet',
    inputs: { shape: 'unknown', wantsHandsOff: false },
  },
  {
    id: 'steady-managed',
    label: 'A steady, known-rate feed where you want to manage cost with a fixed shard count',
    inputs: { shape: 'steady', wantsHandsOff: false },
  },
  {
    id: 'steady-handsoff',
    label: 'A steady feed, but the team doesn\u2019t want to plan or manage shards',
    inputs: { shape: 'steady', wantsHandsOff: true },
  },
];
