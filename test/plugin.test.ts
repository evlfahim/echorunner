import { describe, it, expect } from 'vitest';
import { plugin, EchoEngine } from '../plugin/index.js';

describe('plugin entry point', () => {
  it('exposes core API and manifest', () => {
    expect(plugin.name).toBe('echorunner');
    expect(plugin.hooks).toContain('run');
    expect(typeof EchoEngine).toBe('function');
  });

  it('run hook returns passed report for seed 42', async () => {
    const { passed, report } = await plugin.run({ seed: 42 });
    expect(passed).toBe(true);
    expect(report.doorsRevealed).toBe(report.doorsTotal);
    expect(report.forksRerouted).toBe(report.forksTotal);
  });

  it('is deterministic across identical seeds', async () => {
    const a = await plugin.run({ seed: 7 });
    const b = await plugin.run({ seed: 7 });
    expect(a.report).toEqual(b.report);
  });
});
