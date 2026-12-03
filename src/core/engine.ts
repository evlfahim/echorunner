import { createRng, range, int, pick, type Rng } from './rng.js';

export interface Door {
  id: string;
  distance: number;
  lane: number;
  revealed: boolean;
}

export interface Fork {
  id: string;
  distance: number;
  lanes: [number, number];
  chosen: number | null;
}

export interface Echo {
  id: number;
  originDistance: number;
  radius: number;
  step: number;
}

export interface PathPoint {
  distance: number;
  lane: number;
}

export interface EngineEvent {
  type: 'echo' | 'door-revealed' | 'fork-reroute';
  step: number;
  detail: string;
}

export interface EngineOptions {
  seed: number;
  trackLength?: number;      // total distance of the track
  stepLength?: number;       // distance per step
  echoRadius?: number;       // reveal radius per echo
  doorCount?: number;
  forkCount?: number;
  lanes?: number;            // number of lanes (y positions)
}

export interface RunReport {
  seed: number;
  steps: number;
  pathLength: number;
  doorsRevealed: number;
  doorsTotal: number;
  forksRerouted: number;
  forksTotal: number;
  events: EngineEvent[];
}

export class EchoEngine {
  readonly seed: number;
  readonly stepLength: number;
  readonly echoRadius: number;
  readonly lanes: number;
  private rng: Rng;
  private trackLength: number;
  private doors: Door[] = [];
  private forks: Fork[] = [];
  private echoes: Echo[] = [];
  private path: PathPoint[] = [];
  private events: EngineEvent[] = [];
  private distance = 0;
  private lane = 0;
  private stepCount = 0;
  private echoId = 0;

  constructor(options: EngineOptions) {
    this.seed = options.seed;
    this.stepLength = options.stepLength ?? 10;
    this.echoRadius = options.echoRadius ?? 60;
    this.trackLength = options.trackLength ?? 1000;
    this.lanes = options.lanes ?? 3;
    this.rng = createRng(this.seed);
    this.generateTrack(options.doorCount ?? 8, options.forkCount ?? 5);
  }

  private generateTrack(doorCount: number, forkCount: number) {
    const rng = this.rng;
    for (let i = 0; i < doorCount; i++) {
      const d = range(rng, 40, this.trackLength - 40);
      this.doors.push({
        id: `door-${i}`,
        distance: d,
        lane: int(rng, 0, this.lanes - 1),
        revealed: false,
      });
    }
    for (let i = 0; i < forkCount; i++) {
      const d = range(rng, 80, this.trackLength - 80);
      const a = int(rng, 0, this.lanes - 1);
      let b = int(rng, 0, this.lanes - 1);
      if (b === a) b = (a + 1) % this.lanes;
      this.forks.push({ id: `fork-${i}`, distance: d, lanes: [a, b], chosen: null });
    }
    this.doors.sort((a, b) => a.distance - b.distance);
    this.forks.sort((a, b) => a.distance - b.distance);
  }

  get currentDistance() { return this.distance; }
  get currentLane() { return this.lane; }
  get currentStep() { return this.stepCount; }
  get doorsList() { return this.doors.map(d => ({ ...d })); }
  get forksList() { return this.forks.map(f => ({ ...f })); }
  get echoesList() { return this.echoes.map(e => ({ ...e })); }
  get pathList() { return this.path.map(p => ({ ...p })); }

  get finished() { return this.distance >= this.trackLength; }

  step(): EngineEvent[] {
    if (this.finished) return [];
    this.stepCount++;
    this.distance += this.stepLength;

    // 1. Emit echo pulse
    const echo: Echo = {
      id: this.echoId++,
      originDistance: this.distance,
      radius: this.echoRadius,
      step: this.stepCount,
    };
    this.echoes.push(echo);
    this.events.push({ type: 'echo', step: this.stepCount, detail: `echo #${echo.id} at ${this.distance}` });

    // 2. Reveal doors within radius of the pulse
    for (const door of this.doors) {
      if (door.revealed) continue;
      if (Math.abs(door.distance - echo.originDistance) <= echo.radius) {
        door.revealed = true;
        this.events.push({ type: 'door-revealed', step: this.stepCount, detail: door.id });
      }
    }

    // 3. Reroute at forks passed this step
    for (const fork of this.forks) {
      if (fork.chosen !== null) continue;
      if (fork.distance <= this.distance && fork.distance > this.distance - this.stepLength) {
        fork.chosen = this.chooseForkLane(fork);
        this.lane = fork.chosen;
        this.events.push({ type: 'fork-reroute', step: this.stepCount, detail: `${fork.id} -> lane ${fork.chosen}` });
      }
    }

    this.path.push({ distance: this.distance, lane: this.lane });
    return this.events.filter(e => e.step === this.stepCount);
  }

  private chooseForkLane(fork: Fork): number {
    // Echo timing: if a door was revealed within the last few steps, prefer the
    // lane whose nearby doors are revealed (sound-guided reroute). Otherwise RNG.
    const recentReveals = this.doors.filter(d => d.revealed && Math.abs(d.distance - fork.distance) <= this.echoRadius);
    if (recentReveals.length > 0) {
      const laneScores = new Map<number, number>();
      for (const d of recentReveals) {
        laneScores.set(d.lane, (laneScores.get(d.lane) ?? 0) + 1);
      }
      let best = fork.lanes[0];
      let bestScore = -1;
      for (const lane of fork.lanes) {
        const s = laneScores.get(lane) ?? 0;
        if (s > bestScore) { bestScore = s; best = lane; }
      }
      if (bestScore > 0) return best;
    }
    return pick(this.rng, fork.lanes);
  }

  run(maxSteps?: number): RunReport {
    const limit = maxSteps ?? Math.ceil(this.trackLength / this.stepLength) + 1;
    while (!this.finished && this.stepCount < limit) this.step();
    return this.getReport();
  }

  getReport(): RunReport {
    return {
      seed: this.seed,
      steps: this.stepCount,
      pathLength: this.distance,
      doorsRevealed: this.doors.filter(d => d.revealed).length,
      doorsTotal: this.doors.length,
      forksRerouted: this.forks.filter(f => f.chosen !== null).length,
      forksTotal: this.forks.length,
      events: this.events.map(e => ({ ...e })),
    };
  }
}
