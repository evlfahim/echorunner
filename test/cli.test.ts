import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'bin', 'echo-runner.mjs');

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
}

describe('echo-runner CLI', () => {
  beforeAll(() => {
    execFileSync('npm', ['run', 'build:core'], { cwd: root, stdio: 'ignore' });
  }, 120000);

  it('run prints a valid JSON report and exits 0 for a passing seed', () => {
    const res = runCli(['run', '--seed', '42']);
    expect(res.status).toBe(0);
    const report = JSON.parse(res.stdout);
    expect(report.seed).toBe(42);
    expect(report.doorsTotal).toBeGreaterThan(0);
    expect(report.forksTotal).toBeGreaterThan(0);
    expect(report.doorsRevealed).toBeGreaterThan(0);
    expect(report.forksRerouted).toBe(report.forksTotal);
    expect(report.passed).toBe(true);
    expect(typeof report.steps).toBe('number');
    expect(typeof report.pathLength).toBe('number');
    expect(Array.isArray(report.events)).toBe(true);
  });

  it('run is deterministic for the same seed', () => {
    const a = JSON.parse(runCli(['run', '--seed', '7']).stdout);
    const b = JSON.parse(runCli(['run', '--seed', '7']).stdout);
    expect(a).toEqual(b);
  });

  it('run respects --track-length and --door-count flags', () => {
    const res = runCli(['run', '--seed', '3', '--track-length', '200', '--door-count', '2', '--fork-count', '1']);
    expect(res.status).toBeLessThan(2);
    const report = JSON.parse(res.stdout);
    expect(report.doorsTotal).toBe(2);
    expect(report.forksTotal).toBe(1);
  });

  it('run exits 2 on invalid --seed', () => {
    const res = runCli(['run', '--seed', 'abc']);
    expect(res.status).toBe(2);
  });

  it('unknown command prints usage and exits 2', () => {
    const res = runCli(['bogus']);
    expect(res.status).toBe(2);
    expect(res.stderr).toContain('Usage');
  });
});

describe('echo-runner CLI missing core', () => {
  it('exits 2 with a one-line hint when dist/core is missing', async () => {
    const { renameSync, existsSync } = await import('node:fs');
    const coreDir = path.join(root, 'dist', 'core');
    const backup = path.join(root, 'dist', 'core.bak');
    const had = existsSync(coreDir);
    if (had) renameSync(coreDir, backup);
    try {
      const res = runCli(['run', '--seed', '42']);
      expect(res.status).toBe(2);
      expect(res.stderr.trim().split('\n')).toHaveLength(1);
      expect(res.stderr).toContain('npm run build:core');
    } finally {
      if (had) renameSync(backup, coreDir);
    }
  });
});
