import type { EchoEngine } from '../core';

export interface RenderState {
  echoAnims: { originDistance: number; lane: number; start: number }[];
}

export class Renderer {
  constructor(private canvas: HTMLCanvasElement) {}

  render(engine: EchoEngine, anims: RenderState['echoAnims'], now: number) {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#141833';
    ctx.fillRect(0, 0, W, H);

    const lanes = 3;
    const laneH = H / lanes;
    const laneY = (lane: number) => laneH * lane + laneH / 2;

    // lane separators
    ctx.strokeStyle = '#232a4d';
    ctx.lineWidth = 1;
    for (let i = 1; i < lanes; i++) {
      ctx.beginPath(); ctx.moveTo(0, laneH * i); ctx.lineTo(W, laneH * i); ctx.stroke();
    }

    const cam = Math.max(0, engine.currentDistance - 200);
    const scale = 0.9; // px per meter
    const toX = (d: number) => (d - cam) * scale;

    // doors
    for (const door of engine.doorsList) {
      const x = toX(door.distance);
      if (x < -20 || x > W + 20) continue;
      const y = laneY(door.lane);
      if (door.revealed) {
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(x - 6, y - 18, 12, 36);
        ctx.fillStyle = '#0d1020';
        ctx.fillRect(x - 2, y - 10, 4, 20);
      } else {
        ctx.strokeStyle = '#3a4270';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x - 6, y - 18, 12, 36);
        ctx.setLineDash([]);
      }
    }

    // forks
    for (const fork of engine.forksList) {
      const x = toX(fork.distance);
      if (x < -20 || x > W + 20) continue;
      ctx.strokeStyle = fork.chosen !== null ? '#9fe8c1' : '#5a6494';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, laneY(fork.lanes[0]));
      ctx.lineTo(x, laneY(fork.lanes[1]));
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.arc(x, laneY(fork.lanes[0]), 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, laneY(fork.lanes[1]), 4, 0, Math.PI * 2); ctx.fill();
    }

    // path trail
    const path = engine.pathList;
    ctx.strokeStyle = 'rgba(159,232,193,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    path.forEach((p, i) => {
      const x = toX(p.distance), y = laneY(p.lane);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // echo rings
    for (const a of anims) {
      const age = (now - a.start) / 600;
      if (age >= 1) continue;
      const x = toX(a.originDistance), y = laneY(a.lane);
      const r = 10 + age * 60;
      ctx.strokeStyle = `rgba(120,200,255,${0.8 * (1 - age)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    }

    // player
    const px = toX(engine.currentDistance), py = laneY(engine.currentLane);
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
