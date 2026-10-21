/**
 * Logic behind <CapacityPicker>: recommends a Kinesis Data Streams capacity
 * mode — on-demand or provisioned — from the shape of a workload. Pure
 * functions, so the browser script stays thin and the recommendation is
 * unit-tested.
 *
 * The two modes (from the Kinesis Data Streams docs):
 *  - On-demand: Kinesis manages the shards automatically and you pay for the
 *    throughput you actually use. Best when throughput is unpredictable or
 *    spiky, or when you simply don't want to manage shard counts.
 *  - Provisioned: you set the number of shards and pay per shard-hour. Best
 *    when throughput is steady and well understood, where a fixed shard count
 *    can be the cheaper, predictable choice.
 */

export type CapacityMode = 'on-demand' | 'provisioned';

/** How predictable the workload's throughput is. */
export type ThroughputShape = 'spiky' | 'steady' | 'unknown';

/** The reader's description of their workload. */
export interface WorkloadInputs {
  /** Is the traffic steady, spiky, or not yet known? */
  shape: ThroughputShape;
  /** Does the team want to avoid managing/capacity-planning shards themselves? */
  wantsHandsOff: boolean;
}

export interface Recommendation {
  mode: CapacityMode;
  /** One-sentence reason, grounded in the capacity-mode docs. */
  reason: string;
}

/**
 * Recommend a capacity mode. On-demand is the safe default for anything that
 * isn't a steady, well-understood load, and for teams that don't want to plan
 * shards; provisioned is recommended only when the load is steady AND the team
 * is willing to manage the shard count.
 */
export function recommend(inputs: WorkloadInputs): Recommendation {
  if (inputs.shape === 'spiky') {
    return {
      mode: 'on-demand',
      reason:
        'Spiky or unpredictable throughput suits on-demand, which scales shards automatically so you never lose records to a too-small stream.',
    };
  }
  if (inputs.shape === 'unknown') {
    return {
      mode: 'on-demand',
      reason:
        'When you don\u2019t yet know the throughput, on-demand lets you start without sizing shards and adapts as the real pattern emerges.',
    };
  }
  // Steady throughput.
  if (inputs.wantsHandsOff) {
    return {
      mode: 'on-demand',
      reason:
        'The load is steady, but choosing hands-off means on-demand manages the shards for you, trading some cost control for no capacity planning.',
    };
  }
  return {
    mode: 'provisioned',
    reason:
      'Steady, well-understood throughput is the case for provisioned: a fixed shard count you manage can be the predictable, lower-cost choice.',
  };
}

/** Human label for a mode. */
export function modeLabel(mode: CapacityMode): string {
  return mode === 'on-demand' ? 'On-demand' : 'Provisioned';
}
