import { describe, expect, it } from 'vitest';
import { heartbeatTimes, normalize, percent, renderResult, seconds, simulate } from '../src/lib/visibility-timeline';

describe('normalize', () => {
  it('rounds to whole seconds and clamps to the supported ranges', () => {
    expect(normalize({ processing: 44.6, timeout: 29.5, heartbeat: false })).toEqual({ processing: 45, timeout: 30, heartbeat: false });
    expect(normalize({ processing: 0, timeout: -5, heartbeat: true })).toEqual({ processing: 1, timeout: 0, heartbeat: true });
    expect(normalize({ processing: 9999, timeout: 9999, heartbeat: false })).toEqual({ processing: 600, timeout: 600, heartbeat: false });
    expect(normalize({ processing: Number.NaN, timeout: Number.NaN, heartbeat: false })).toEqual({ processing: 1, timeout: 0, heartbeat: false });
  });
});

describe('seconds', () => {
  it('formats whole and fractional seconds', () => {
    expect(seconds(45)).toBe('45 s');
    expect(seconds(2.5)).toBe('2.5 s');
  });
});

describe('simulate', () => {
  it('processes once when the work finishes inside the visibility timeout', () => {
    const r = simulate({ processing: 20, timeout: 30, heartbeat: false });
    expect(r.outcome).toBe('once');
    expect(r.events.map((e) => [e.t, e.worker])).toEqual([
      [0, 'A'],
      [20, 'A'],
    ]);
    expect(r.events[1].text).toContain('10 s before the visibility timeout ends');
    expect(r.lanes).toEqual([{ worker: 'A', work: [0, 20], hidden: [0, 20] }]);
    expect(r.summary).toMatch(/^Processed once\./);
  });

  it('treats finishing exactly at the timeout as too late', () => {
    expect(simulate({ processing: 30, timeout: 30, heartbeat: false }).outcome).toBe('twice');
  });

  it('runs the work twice when processing outlasts the timeout (the 45 s worker, 30 s default)', () => {
    const r = simulate({ processing: 45, timeout: 30, heartbeat: false });
    expect(r.outcome).toBe('twice');
    expect(r.events.map((e) => [e.t, e.worker])).toEqual([
      [0, 'A'],
      [30, null],
      [30, 'B'],
      [45, 'A'],
      [45, 'A'],
      [60, null],
      [75, 'B'],
    ]);
    // The stale delete is described as uncertain, never as a definite success or failure.
    expect(r.events[4].text).toContain('might not be deleted');
    expect(r.lanes).toEqual([
      { worker: 'A', work: [0, 45], hidden: [0, 30] },
      { worker: 'B', work: [30, 75], hidden: [30, 60] },
    ]);
    expect(r.horizon).toBe(75);
    expect(r.summary).toMatch(/^The card was charged twice\./);
  });

  it('a heartbeat keeps the message hidden until the work is done', () => {
    const r = simulate({ processing: 45, timeout: 30, heartbeat: true });
    expect(r.outcome).toBe('once');
    expect(r.extensions).toBe(2); // at 15 s and 30 s
    expect(r.events.map((e) => e.t)).toEqual([0, 15, 30, 45]);
    expect(r.events[1].text).toContain('hidden until 45 s');
    expect(r.events.every((e) => e.worker === 'A')).toBe(true);
    expect(r.summary).toContain('2 times');
  });

  it('says "1 time" for a single extension', () => {
    expect(simulate({ processing: 20, timeout: 20, heartbeat: true }).summary).toContain('extended the visibility timeout 1 time,');
  });

  it('a heartbeat is not needed, and not used, when the work fits', () => {
    const r = simulate({ processing: 10, timeout: 30, heartbeat: true });
    expect(r.outcome).toBe('once');
    expect(r.extensions).toBe(0);
  });

  it('a zero timeout never hides the message, even with a heartbeat', () => {
    const r = simulate({ processing: 10, timeout: 0, heartbeat: true });
    expect(r.outcome).toBe('twice');
    expect(r.events[1]).toMatchObject({ t: 0, worker: 'B' });
    expect(r.events.some((e) => e.text.includes('visibility timeout ends'))).toBe(false);
    expect(r.summary).toContain('0 s never hides the message');
  });

  it('keeps events in time order', () => {
    for (const [processing, timeout] of [[45, 30], [100, 20], [5, 60], [61, 60]]) {
      for (const heartbeat of [false, true]) {
        const ts = simulate({ processing, timeout, heartbeat }).events.map((e) => e.t);
        expect(ts).toEqual([...ts].sort((a, b) => a - b));
      }
    }
  });
});

describe('heartbeatTimes', () => {
  it('extends every half timeout while the work runs', () => {
    expect(heartbeatTimes(45, 30)).toEqual([15, 30]);
    expect(heartbeatTimes(30, 30)).toEqual([15]);
    expect(heartbeatTimes(10, 30)).toEqual([]);
    expect(heartbeatTimes(10, 0)).toEqual([]);
  });
});

describe('percent', () => {
  it('maps a time onto the axis and clamps', () => {
    expect(percent(30, 60)).toBe(50);
    expect(percent(90, 60)).toBe(100);
    expect(percent(5, 0)).toBe(0);
  });
});

describe('renderResult', () => {
  it('renders the summary, one lane per worker and every event, with the outcome as a class', () => {
    const html = renderResult(simulate({ processing: 45, timeout: 30, heartbeat: false }));
    expect(html).toContain('class="vt-result vt-twice"');
    expect(html.match(/class="vt-lane"/g)).toHaveLength(2);
    expect(html.match(/<li /g)).toHaveLength(7);
    expect(html).toContain('<p class="vt-summary">The card was charged twice.');
    // Worker B's processing bar starts 30/75 of the way along the axis.
    expect(html).toContain('left:40.00%;width:60.00%');
    // The chart is decorative; the events carry the information as text.
    expect(html).toContain('class="vt-chart" aria-hidden="true"');
  });

  it('escapes text', () => {
    const r = simulate({ processing: 20, timeout: 30, heartbeat: false });
    r.events[0].text = '<b>&</b>';
    expect(renderResult(r)).toContain('&lt;b&gt;&amp;&lt;/b&gt;');
  });
});
