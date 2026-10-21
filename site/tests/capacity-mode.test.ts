import { describe, expect, it } from 'vitest';
import { modeLabel, recommend, type WorkloadInputs } from '../src/lib/capacity-mode';
import { scenarios, shapeOptions } from '../src/lib/capacity-mode-data';

const w = (over: Partial<WorkloadInputs> = {}): WorkloadInputs => ({
  shape: 'steady',
  wantsHandsOff: false,
  ...over,
});

describe('recommend', () => {
  it('recommends on-demand for spiky throughput, regardless of hands-off', () => {
    expect(recommend(w({ shape: 'spiky' })).mode).toBe('on-demand');
    expect(recommend(w({ shape: 'spiky', wantsHandsOff: true })).mode).toBe('on-demand');
  });

  it('recommends on-demand when throughput is not known yet', () => {
    expect(recommend(w({ shape: 'unknown' })).mode).toBe('on-demand');
  });

  it('recommends provisioned for steady throughput when the team will manage shards', () => {
    expect(recommend(w({ shape: 'steady', wantsHandsOff: false })).mode).toBe('provisioned');
  });

  it('recommends on-demand for steady throughput when the team wants hands-off', () => {
    expect(recommend(w({ shape: 'steady', wantsHandsOff: true })).mode).toBe('on-demand');
  });

  it('always gives a non-empty reason', () => {
    for (const shape of ['spiky', 'steady', 'unknown'] as const) {
      for (const wantsHandsOff of [true, false]) {
        expect(recommend({ shape, wantsHandsOff }).reason.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('modeLabel', () => {
  it('maps modes to human labels', () => {
    expect(modeLabel('on-demand')).toBe('On-demand');
    expect(modeLabel('provisioned')).toBe('Provisioned');
  });
});

describe('scenario data', () => {
  it('covers both capacity modes across the worked scenarios', () => {
    const modes = new Set(scenarios.map((s) => recommend(s.inputs).mode));
    expect(modes).toEqual(new Set(['on-demand', 'provisioned']));
  });

  it('has unique scenario ids', () => {
    expect(new Set(scenarios.map((s) => s.id)).size).toBe(scenarios.length);
  });

  it('offers a shape option for every throughput shape used in scenarios', () => {
    const offered = new Set(shapeOptions.map((o) => o.value));
    for (const s of scenarios) expect(offered.has(s.inputs.shape)).toBe(true);
  });
});
