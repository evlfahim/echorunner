# EchoRunner

> A local-first browser runner where the player's own echoes (sound pulses) reveal hidden doors and reroute the path, turning sound into the core game mechanic instead of a cosmetic extra.

Task: EchoRunner: browser runner where echoes reveal hidden doors and reroute the path; better than generic runners by making sound the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- generic runners that treat sound as decoration
- browser test runners that only report pass/fail without gameplay feedback
- wasm-server-runner-style static servers that don't give the runner a live, interactive loop

## Features
- Sound-as-mechanic: each jump/step emits an echo pulse that reveals hidden doors within a radius
- Echo-based path rerouting: doors and obstacles reshape the upcoming track based on echo timing
- Local-first: zero paid services, runs with a single command in the browser
- CLI runner (echo-runner) that serves the game and reports run results, like a test runner
- Headless mode: run a scripted echo-path in Node and emit a JSON report (pass/fail, doors revealed, path length)
- Plugin API: core engine is a pure module with no DOM dependency, so it can be wrapped as a browser extension, VS Code extension, or Sentry-style plugin
- Deterministic seeded runs for reproducible testing
- Live reload dev server with instant feedback

## Stack
TypeScript + Vite + plain Canvas/WebAudio in the browser, Node CLI wrapper (no paid services)

## Becoming a plugin
Core engine (echo simulation, door reveal, path reroute) lives in a DOM-free TypeScript package; the browser UI and the Node CLI are thin adapters. Wrap as a plugin by importing the core and registering a runner hook (e.g., Sentry-style plugin that runs EchoRunner headlessly and reports the JSON result).

## Steps
- [x] 1. npm init and install typescript, vite, vitest; add npm test script
- [x] 2. Write core engine: echo pulse simulation, hidden-door reveal radius, path reroute logic with seeded RNG
- [x] 3. Add unit tests for echo reveal and reroute determinism; run vitest
- [x] 4. Build browser UI: canvas track, player, echo visuals, WebAudio pulses
- [x] 5. Add CLI: echo-runner serve (dev server) and echo-runner run (headless seeded run, JSON report)
- [x] 6. Add headless JSON report test and verify CLI output
- [x] 7. Add plugin entry point: export core API and a minimal plugin manifest
- [x] 8. Add README with run instructions and plugin-wrapping guide
- [x] 9. Make vite build preserve dist/core (or document build:core after build) and add a prebuild check
- [ ] 10. Improve CLI missing-core error to a clear one-line message with exit 2 and a hint to run npm run build:core
- [ ] 11. Align README example report with actual CLI output and note the build ordering in Quick start
- [ ] 12. Add a minimal browser UI smoke test or headless render check for main.ts/renderer/audio
