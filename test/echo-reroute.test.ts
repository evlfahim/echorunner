import { describe, it, expect } from 'vitest';
import { EchoEngine } from '../src/core/engine';

describe('echo reveal', () => {
  it('reveals a door exactly at the radius boundary', () => {
    // stepLength 10, echoRadius 60: echo at distance d reveals doors within [d-60, d+60]
    const e = new EchoEngine({ seed: 5, trackLength: 100, stepLength: 10, echoRadius: 60, doorCount: 1, forkCount: 0 });
    const door = e.doorsList[0];
    // run until first echo reaches the door
    while (!e.finished && !e.doorsList[0].revealed) e.step();
    const revealed = e.doorsList[0].revealed;
    expect(revealed).toBe(true);
    const echo = e.echoesList.find(ec => Math.abs(ec.originDistance - door.distance) <= ec.radius);
    expect(echo).toBeDefined();
  });

  it('never reveals a door beyond the radius', () => {
    const e = new EchoEngine({ seed: 11, trackLength: 500, stepLength: 10, echoRadius: 30, doorCount: 6, forkCount: 0 });
    e.run();
    for (const d of e.doorsList) {
      if (d.revealed) {
        const ok = e.echoesList.some(ec => Math.abs(ec.originDistance - d.distance) <= ec.radius);
        expect(ok).toBe(true);
      }
    }
  });

  it('emits one echo event per step', () => {
    const e = new EchoEngine({ seed: 3, trackLength: 100, stepLength: 10, echoRadius: 20, doorCount: 0, forkCount: 0 });
    e.run();
    const echoEvents = e.getReport().events.filter(ev => ev.type === 'echo');
    expect(echoEvents.length).toBe(e.getReport().steps);
  });
});

describe('reroute determinism', () => {
  it('produces identical chosen lanes across identical seeds', () => {
    const opts = { seed: 1234, trackLength: 600, stepLength: 10, echoRadius: 50, doorCount: 6, forkCount: 6 };
    const a = new EchoEngine(opts); const b = new EchoEngine(opts);
    a.run(); b.run();
    expect(a.forksList.map(f => f.chosen)).toEqual(b.forksList.map(f => f.chosen));
    expect(a.pathList).toEqual(b.pathList);
  });

  it('chosen lane is always one of the fork lanes', () => {
    const e = new EchoEngine({ seed: 77, trackLength: 800, stepLength: 10, echoRadius: 40, doorCount: 8, forkCount: 8 });
    e.run();
    for (const f of e.forksList) {
      expect(f.chosen).not.toBeNull();
      expect(f.lanes).toContain(f.chosen);
    }
  });

  it('path lane changes only at forks', () => {
    const e = new EchoEngine({ seed: 21, trackLength: 500, stepLength: 10, echoRadius: 50, doorCount: 4, forkCount: 4 });
    e.run();
    const path = e.pathList;
    const forkDists = new Set(e.forksList.map(f => Math.floor(f.distance / 10) * 10));
    for (let i = 1; i < path.length; i++) {
      if (path[i].lane !== path[i - 1].lane) {
        // lane change must coincide with a fork step
        const stepDist = path[i].distance;
        const nearFork = e.forksList.some(f => Math.abs(f.distance - stepDist) < 10);
        expect(nearFork).toBe(true);
      }
    }
    expect(forkDists.size).toBeGreaterThan(0);
  });

  it('report is internally consistent', () => {
    const e = new EchoEngine({ seed: 42, trackLength: 400, stepLength: 10, echoRadius: 50, doorCount: 5, forkCount: 4 });
    const r = e.run();
    expect(r.pathLength).toBe(r.steps * 10);
    expect(r.doorsRevealed).toBeLessThanOrEqual(r.doorsTotal);
    expect(r.forksRerouted).toBe(r.forksTotal);
    expect(r.events.length).toBeGreaterThan(0);
  });
});
