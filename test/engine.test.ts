import { describe, it, expect } from 'vitest';
import { EchoEngine } from '../src/core/engine';

describe('EchoEngine', () => {
  it('is deterministic for a given seed', () => {
    const a = new EchoEngine({ seed: 42, trackLength: 300, stepLength: 10, echoRadius: 50, doorCount: 5, forkCount: 3 });
    const b = new EchoEngine({ seed: 42, trackLength: 300, stepLength: 10, echoRadius: 50, doorCount: 5, forkCount: 3 });
    const ra = a.run(); const rb = b.run();
    expect(ra.steps).toBe(rb.steps);
    expect(ra.doorsRevealed).toBe(rb.doorsRevealed);
    expect(ra.forksRerouted).toBe(rb.forksRerouted);
    expect(ra.events).toEqual(rb.events);
  });

  it('reveals doors within echo radius', () => {
    const e = new EchoEngine({ seed: 7, trackLength: 200, stepLength: 10, echoRadius: 60, doorCount: 4, forkCount: 0 });
    e.run();
    const report = e.getReport();
    expect(report.doorsRevealed).toBeGreaterThan(0);
    for (const d of e.doorsList) {
      if (d.revealed) {
        const echo = e.echoesList.find(ec => Math.abs(ec.originDistance - d.distance) <= ec.radius);
        expect(echo).toBeDefined();
      }
    }
  });

  it('reroutes at forks', () => {
    const e = new EchoEngine({ seed: 99, trackLength: 400, stepLength: 10, echoRadius: 50, doorCount: 3, forkCount: 4 });
    const report = e.run();
    expect(report.forksRerouted).toBe(report.forksTotal);
    for (const f of e.forksList) expect(f.chosen).not.toBeNull();
  });

  it('different seeds give different reports', () => {
    const a = new EchoEngine({ seed: 1, trackLength: 300, stepLength: 10, doorCount: 5, forkCount: 3 }).run();
    const b = new EchoEngine({ seed: 2, trackLength: 300, stepLength: 10, doorCount: 5, forkCount: 3 }).run();
    expect(JSON.stringify(a.events)).not.toBe(JSON.stringify(b.events));
  });
});
