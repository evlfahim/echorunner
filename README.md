# EchoRunner

A local-first browser runner where the player's own echoes (sound pulses) reveal hidden doors and reroute the path — sound is the core mechanic, not a cosmetic extra.

## Quick start

```bash
npm install
npm run build:core   # compile the DOM-free core to dist/core
npm run serve        # start the dev server (or: npm run dev)
```

Note on build ordering: `npm run build` (vite) runs `build:core` first via a `prebuild` hook and does not wipe `dist/core` (`emptyOutDir: false`), so `dist/core` is always present after a production build. If you run `vite build` directly, run `npm run build:core` afterwards. The CLI needs `dist/core` — if it is missing, `echo-runner run` exits 2 with a hint to run `npm run build:core`.

Open the printed URL (default http://localhost:5173). Use **Start/Pause**, **Step**, **Reset**, set a seed, and toggle sound.

## CLI

```bash
npm run cli -- run --seed 42     # headless seeded run, prints JSON report
npm run cli -- serve --port 5173 # dev server via the CLI
```

Or after `npm link`: `echo-runner run --seed 42` / `echo-runner serve --port 5173`.

`run` flags: `--seed`, `--track-length`, `--step-length`, `--echo-radius`, `--door-count`, `--fork-count`. Exit code 0 = passed (doors revealed and all forks rerouted), 1 = failed, 2 = usage error.

Example report:

```json
{
  "seed": 42,
  "steps": 100,
  "pathLength": 1000,
  "doorsRevealed": 8,
  "doorsTotal": 8,
  "forksRerouted": 5,
  "forksTotal": 5,
  "events": [
    { "type": "echo", "step": 1, "detail": "echo #0 at 10" }
  ],
  "passed": true
}
```

The full report also includes an `events` array (one entry per echo/reveal/reroute, 113 entries for seed 42); the example above shows the summary fields plus the first event.

## How it works

- Each step emits an **echo pulse** (radius = `echoRadius`).
- Hidden **doors** within an echo's radius are revealed.
- At **forks**, the echo timing/seed deterministically chooses a lane, rerouting the path.
- Everything is seeded (`createRng`), so identical seeds produce identical runs.

## Project layout

- `src/core/` — DOM-free engine (`EchoEngine`, RNG). Pure TypeScript, no browser APIs.
- `src/ui/` — Canvas renderer + WebAudio pulses (browser adapter).
- `src/main.ts` — browser wiring (HUD, controls).
- `bin/echo-runner.mjs` — CLI (`serve`, `run`).
- `plugin/` — plugin entry point + manifest.
- `test/` — vitest suite (engine, reroute, CLI, plugin, headless UI smoke).

## Development

```bash
npm test          # vitest
npm run build     # vite production build
npm run build:core
```

## Plugin wrapping

The core engine is a pure module with no DOM dependency. To wrap it as a plugin (browser extension, VS Code extension, Sentry-style plugin):

```js
import { plugin, EchoEngine } from 'echorunner';

const { passed, report } = await plugin.run({ seed: 42 });
// or drive the engine directly:
const engine = new EchoEngine({ seed: 42 });
const report = engine.run();
```

- Package entry: `plugin/index.js` (re-exports core API + `plugin` manifest object with a `run` hook).
- `./core` subpath export gives direct access to the engine (`dist/core/index.js`).
- `plugin/manifest.json` is a minimal manifest (name, version, hooks).
- To register as a Sentry-style plugin: import `plugin`, call `plugin.run(options)` from your hook, and forward `{ passed, report }` to your reporting pipeline.

## License

MIT
