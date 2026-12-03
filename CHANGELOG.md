# Changelog

## 0.1.0

Initial release.

- Sound-as-mechanic echo pulses: each step emits a pulse that reveals hidden doors within radius
- Echo-based path rerouting at forks (deterministic, seeded)
- Local-first browser UI: canvas track, player, echo visuals, WebAudio pulses
- CLI runner (`echo-runner serve` / `echo-runner run`) with headless JSON report (pass/fail, doors revealed, path length)
- Deterministic seeded runs via `createRng`
- DOM-free core engine package with plugin entry point and manifest
- Live reload dev server
- Vitest suite: engine, reroute determinism, CLI, plugin, headless UI smoke
