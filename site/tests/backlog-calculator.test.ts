import { describe, expect, it } from 'vitest';
import { calculate, normalize, renderResult, round } from '../src/lib/backlog-calculator';

describe('calculate', () => {
  it('reproduces the EC2 Auto Scaling docs example: target 100, backlog 150, scale out by 5', () => {
    const r = calculate({ messages: 1500, instances: 10, secondsPerMessage: 0.1, acceptableLatency: 10 });
    expect(r.target).toBeCloseTo(100);
    expect(r.backlogPerInstance).toBe(150);
    expect(r.desired).toBe(15);
    expect(r.change).toBe(5);
    expect(r.status).toBe('scale-out');
    expect(r.summary).toBe(
      'The target is 100 messages per instance and backlog per instance is 150, so target tracking would scale out by 5 to 15 instances.',
    );
  });

  it('scales in when the backlog is below target', () => {
    const r = calculate({ messages: 300, instances: 10, secondsPerMessage: 0.1, acceptableLatency: 10 });
    expect(r).toMatchObject({ status: 'scale-in', desired: 3, change: -7 });
    expect(r.summary).toContain('scale in by 7 to 3 instances');
  });

  it('stays put when on target', () => {
    const r = calculate({ messages: 1000, instances: 10, secondsPerMessage: 0.1, acceptableLatency: 10 });
    expect(r).toMatchObject({ status: 'on-target', desired: 10, change: 0 });
    expect(r.summary).toContain('stay at 10 instances');
  });

  it('rounds the needed instances up', () => {
    expect(calculate({ messages: 1001, instances: 10, secondsPerMessage: 0.1, acceptableLatency: 10 }).desired).toBe(11);
  });

  it('handles a group with no running instances', () => {
    const r = calculate({ messages: 250, instances: 0, secondsPerMessage: 0.1, acceptableLatency: 10 });
    expect(r.backlogPerInstance).toBeNull();
    expect(r).toMatchObject({ status: 'scale-out', desired: 3, change: 3 });
    expect(r.summary).toContain('there are no running instances');
  });

  it('flags an acceptable latency shorter than the time to process one message', () => {
    const r = calculate({ messages: 100, instances: 4, secondsPerMessage: 5, acceptableLatency: 2 });
    expect(r.status).toBe('impossible');
    expect(r.change).toBe(0);
    expect(r.summary).toContain('no number of instances can meet it');
  });
});

describe('normalize', () => {
  it('rounds counts, keeps times positive and rejects junk', () => {
    expect(normalize({ messages: 10.6, instances: -3, secondsPerMessage: 0, acceptableLatency: Number.NaN })).toEqual({
      messages: 11,
      instances: 0,
      secondsPerMessage: 0.001,
      acceptableLatency: 0.001,
    });
  });
});

describe('round', () => {
  it('formats whole numbers with separators and others to 2 decimals', () => {
    expect(round(1500)).toBe('1,500');
    expect(round(0.1)).toBe('0.1');
    expect(round(2 / 3)).toBe('0.67');
  });
});

describe('renderResult', () => {
  it('shows the calculation and the result, with the status as a class', () => {
    const html = renderResult(calculate({ messages: 1500, instances: 10, secondsPerMessage: 0.1, acceptableLatency: 10 }));
    expect(html).toContain('class="bc-result bc-scale-out"');
    expect(html).toContain('<td>10 s ÷ 0.1 s</td><td>100</td>');
    expect(html).toContain('<td>1,500 ÷ 10</td><td>150</td>');
    expect(html).toContain('<td>1,500 ÷ 100, rounded up</td><td>15</td>');
  });

  it('omits the instances-needed row when the latency is impossible', () => {
    const html = renderResult(calculate({ messages: 100, instances: 4, secondsPerMessage: 5, acceptableLatency: 2 }));
    expect(html).not.toContain('Instances needed');
  });
});
