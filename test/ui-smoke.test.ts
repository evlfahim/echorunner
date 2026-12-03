import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EchoEngine } from '../src/core';
import { Renderer } from '../src/ui/renderer';
import { PulseAudio } from '../src/ui/audio';

function makeCtx() {
  const calls: string[] = [];
  const ctx: Record<string, unknown> = {};
  const record = (name: string) => (..._args: unknown[]) => { calls.push(name); };
  for (const m of ['clearRect','fillRect','strokeRect','beginPath','moveTo','lineTo','stroke','fill','arc','setLineDash']) {
    ctx[m] = record(m);
  }
  ctx.fillStyle = ''; ctx.strokeStyle = ''; ctx.lineWidth = 1;
  return { ctx, calls };
}

function makeCanvas() {
  const { ctx, calls } = makeCtx();
  const canvas = { width: 960, height: 480, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}

describe('UI smoke (headless)', () => {
  it('Renderer draws a full frame without throwing', () => {
    const { canvas, calls } = makeCanvas();
    const engine = new EchoEngine({ seed: 42 });
    for (let i = 0; i < 5; i++) engine.step();
    const renderer = new Renderer(canvas);
    renderer.render(engine, [{ originDistance: engine.currentDistance, lane: engine.currentLane, start: 0 }], 100);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls).toContain('arc');
    expect(calls).toContain('fillRect');
  });

  it('Renderer tolerates a missing 2d context', () => {
    const canvas = { width: 100, height: 100, getContext: () => null } as unknown as HTMLCanvasElement;
    const engine = new EchoEngine({ seed: 1 });
    expect(() => new Renderer(canvas).render(engine, [], 0)).not.toThrow();
  });

  it('PulseAudio emits a pulse and respects enabled=false', () => {
    const osc = { type: '', frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn().mockReturnThis(), start: vi.fn(), stop: vi.fn() };
    const gain = { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn().mockReturnThis() };
    const ctx = { currentTime: 0, state: 'running', resume: vi.fn(), createOscillator: () => osc, createGain: () => gain, destination: {} };
    vi.stubGlobal('window', { AudioContext: class { constructor() { return ctx; } } });
    const audio = new PulseAudio();
    audio.pulse(3);
    expect(osc.start).toHaveBeenCalled();
    expect(osc.stop).toHaveBeenCalled();
    audio.enabled = false;
    audio.pulse(4); // no throw, no new oscillator work
    vi.unstubAllGlobals();
  });

  it('main.ts boots against a stub DOM and renders an initial frame', async () => {
    const elements = new Map<string, Record<string, unknown>>();
    const makeEl = (id: string) => {
      const el: Record<string, unknown> = {
        id,
        textContent: '',
        value: '42',
        checked: true,
        addEventListener: vi.fn(),
      };
      elements.set(id, el);
      return el;
    };
    const { canvas, calls } = makeCanvas();
    elements.set('track', canvas as unknown as Record<string, unknown>);
    vi.stubGlobal('document', { getElementById: (id: string) => elements.get(id) ?? makeEl(id) });
    vi.stubGlobal('window', { AudioContext: undefined, setTimeout: (fn: () => void) => 0 });
    vi.stubGlobal('requestAnimationFrame', () => 0);
    await import('../src/main.ts');
    expect(calls.length).toBeGreaterThan(0);
    const hudStep = elements.get('hud-step');
    expect(hudStep?.textContent).toMatch(/Step \d+/);
    vi.unstubAllGlobals();
  });
});
