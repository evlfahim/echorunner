import type { EchoEngine as EchoEngineType, EngineOptions, RunReport, Door, Fork, Echo, PathPoint, EngineEvent, Rng } from '../dist/core/index.js';

export declare const EchoEngine: typeof EchoEngineType;
export declare const createRng: (seed: number) => Rng;
export declare const range: (rng: Rng, min: number, max: number) => number;
export declare const int: (rng: Rng, min: number, max: number) => number;
export declare const pick: <T>(rng: Rng, arr: readonly T[]) => T;

export interface PluginRunOptions extends Partial<EngineOptions> { seed?: number }
export interface PluginRunResult { passed: boolean; report: RunReport }

export declare const plugin: {
  name: string;
  version: string;
  description: string;
  hooks: string[];
  run(options?: PluginRunOptions): Promise<PluginRunResult>;
};

export default plugin;
