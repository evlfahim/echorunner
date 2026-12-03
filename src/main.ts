import { EchoEngine } from './core';
import { Renderer } from './ui/renderer';
import { PulseAudio } from './ui/audio';

const canvas = document.getElementById('track') as HTMLCanvasElement;
const seedInput = document.getElementById('seed') as HTMLInputElement;
const startBtn = document.getElementById('start') as HTMLButtonElement;
const stepBtn = document.getElementById('step') as HTMLButtonElement;
const resetBtn = document.getElementById('reset') as HTMLButtonElement;
const soundChk = document.getElementById('sound') as HTMLInputElement;
const hudStep = document.getElementById('hud-step') as HTMLSpanElement;
const hudDoors = document.getElementById('hud-doors') as HTMLSpanElement;
const hudForks = document.getElementById('hud-forks') as HTMLSpanElement;
const hudDist = document.getElementById('hud-dist') as HTMLSpanElement;

const renderer = new Renderer(canvas);
const audio = new PulseAudio();
let engine = new EchoEngine({ seed: Number(seedInput.value) || 42 });
let anims: { originDistance: number; lane: number; start: number }[] = [];
let running = false;
let rafId = 0;

function hud() {
  const r = engine.getReport();
  hudStep.textContent = `Step ${r.steps}`;
  hudDoors.textContent = `Doors ${r.doorsRevealed}/${r.doorsTotal}`;
  hudForks.textContent = `Forks ${r.forksRerouted}/${r.forksTotal}`;
  hudDist.textContent = `${Math.round(r.pathLength)}m`;
}

function doStep() {
  const events = engine.step();
  if (events.length === 0) { running = false; return; }
  const echo = events.find(e => e.type === 'echo');
  if (echo) {
    anims.push({ originDistance: engine.currentDistance, lane: engine.currentLane, start: performance.now() });
    audio.pulse(engine.currentStep);
  }
  hud();
}

function loop() {
  if (running) {
    doStep();
    draw();
    rafId = window.setTimeout(() => requestAnimationFrame(loop), 120) as unknown as number;
    return;
  }
  draw();
}

function draw() {
  const now = performance.now();
  anims = anims.filter(a => now - a.start < 600);
  renderer.render(engine, anims, now);
}

function reset() {
  engine = new EchoEngine({ seed: Number(seedInput.value) || 42 });
  anims = [];
  running = false;
  hud();
  draw();
}

startBtn.addEventListener('click', () => {
  if (engine.finished) reset();
  running = !running;
  startBtn.textContent = running ? 'Pause' : 'Start';
  if (running) loop();
});
stepBtn.addEventListener('click', () => { running = false; startBtn.textContent = 'Start'; doStep(); draw(); });
resetBtn.addEventListener('click', () => { running = false; startBtn.textContent = 'Start'; reset(); });
seedInput.addEventListener('change', reset);
soundChk.addEventListener('change', () => { audio.enabled = soundChk.checked; });

hud();
draw();
