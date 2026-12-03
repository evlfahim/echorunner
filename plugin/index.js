/**
 * EchoRunner plugin entry point.
 * Re-exports the DOM-free core engine API and a minimal plugin manifest
 * so the engine can be wrapped as a browser extension, VS Code extension,
 * or Sentry-style plugin.
 *
 * Requires `npm run build:core` first (loads dist/core/index.js).
 */
import { EchoEngine, createRng, range, int, pick } from '../dist/core/index.js';

export { EchoEngine, createRng, range, int, pick };

export const plugin = {
  name: 'echorunner',
  version: '1.0.0',
  description: 'Local-first browser runner where echoes reveal hidden doors and reroute the path',
  hooks: ['run'],
  /**
   * Sentry-style hook: run a headless seeded run and return the report.
   * Returns { passed, report } — passed mirrors the CLI exit-code logic.
   */
  async run(options = {}) {
    const engine = new EchoEngine({ seed: options.seed ?? 1, ...options });
    const report = engine.run();
    const passed = report.doorsRevealed > 0 && report.forksRerouted === report.forksTotal;
    return { passed, report };
  },
};

export default plugin;
